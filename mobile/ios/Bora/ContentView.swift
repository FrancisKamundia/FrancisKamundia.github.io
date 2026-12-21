import SwiftUI
import WebKit
import AVFoundation

struct ContentView: View {
    @State private var progress: Double = 0
    @State private var failed = false
    @State private var reloadToken = UUID()
    @StateObject private var scan = ScanBridge()

    // Point this at the deployed app.html. For the local demo use
    // http://localhost:8000/app.html (see Info.plist ATS exceptions).
    private let home = URL(string: "http://localhost:8000/app.html")!

    private let ink = Color(red: 4 / 255, green: 20 / 255, blue: 15 / 255)
    private let emerald = Color(red: 52 / 255, green: 211 / 255, blue: 153 / 255)

    var body: some View {
        ZStack(alignment: .top) {
            ink.ignoresSafeArea()

            WebView(url: home, progress: $progress, failed: $failed, scan: scan)
                .id(reloadToken)
                .ignoresSafeArea(edges: .bottom)

            if progress < 1 && !failed {
                ProgressView()
                    .tint(emerald)
                    .padding(.top, 10)
            }

            if failed {
                VStack(spacing: 14) {
                    Image(systemName: "wifi.exclamationmark")
                        .font(.system(size: 30, weight: .light))
                        .foregroundColor(emerald)
                    Text("The wallet can't reach the ledger")
                        .font(.system(size: 17, weight: .semibold))
                        .foregroundColor(Color(red: 244 / 255, green: 234 / 255, blue: 208 / 255))
                    Text("Check the server, then try again. Receipts already on this phone stay readable.")
                        .font(.system(size: 13))
                        .multilineTextAlignment(.center)
                        .foregroundColor(Color(red: 138 / 255, green: 169 / 255, blue: 155 / 255))
                        .padding(.horizontal, 40)
                    Button("Try again") {
                        failed = false
                        progress = 0
                        reloadToken = UUID()
                    }
                    .font(.system(size: 14, weight: .semibold))
                    .foregroundColor(ink)
                    .padding(.horizontal, 22)
                    .padding(.vertical, 10)
                    .background(emerald)
                    .clipShape(Capsule())
                    .padding(.top, 4)
                }
                .frame(maxWidth: .infinity, maxHeight: .infinity)
                .background(ink)
            }
        }
        .sheet(isPresented: $scan.open) {
            QRScannerView { value, reason in
                scan.deliver(value, reason: reason)
            }
        }
    }
}

/* Routes scan requests from the web layer to the native scanner.
   JS calls webkit.messageHandlers.zsScan.postMessage({}); results go back
   through window.ZS.onNativeScan(value, reason). */
final class ScanBridge: ObservableObject {
    @Published var open = false
    weak var web: WKWebView?

    func request() {
        DispatchQueue.main.async { self.open = true }
    }

    func deliver(_ value: String?, reason: String?) {
        DispatchQueue.main.async {
            self.open = false
            guard let web = self.web else { return }
            let payload: [Any] = [value ?? NSNull(), reason ?? NSNull()]
            guard let data = try? JSONSerialization.data(withJSONObject: payload),
                  let json = String(data: data, encoding: .utf8) else { return }
            web.evaluateJavaScript(
                "window.ZS&&window.ZS.onNativeScan.apply(window.ZS,\(json));",
                completionHandler: nil
            )
        }
    }
}

struct WebView: UIViewRepresentable {
    let url: URL
    @Binding var progress: Double
    @Binding var failed: Bool
    let scan: ScanBridge

    func makeCoordinator() -> Coordinator { Coordinator(self) }

    func makeUIView(context: Context) -> WKWebView {
        let config = WKWebViewConfiguration()
        config.defaultWebpagePreferences.allowsContentJavaScript = true
        config.allowsInlineMediaPlayback = true
        config.userContentController.add(context.coordinator, name: "zsScan")

        let web = WKWebView(frame: .zero, configuration: config)
        web.isOpaque = false
        web.backgroundColor = .clear
        web.scrollView.backgroundColor = .clear
        web.navigationDelegate = context.coordinator
        web.uiDelegate = context.coordinator
        web.allowsBackForwardNavigationGestures = true
        context.coordinator.observe(web)
        scan.web = web
        web.load(URLRequest(url: url))
        return web
    }

    func updateUIView(_ web: WKWebView, context: Context) {}

    final class Coordinator: NSObject, WKNavigationDelegate, WKScriptMessageHandler, WKUIDelegate {
        private var parent: WebView
        private var observations: [NSKeyValueObservation] = []

        init(_ parent: WebView) {
            self.parent = parent
        }

        func observe(_ web: WKWebView) {
            observations.append(web.observe(\.estimatedProgress, options: [.new]) { [weak self] view, _ in
                let value = view.estimatedProgress
                DispatchQueue.main.async { self?.parent.progress = value }
            })
        }

        func userContentController(_ userContentController: WKUserContentController,
                                   didReceive message: WKScriptMessage) {
            if message.name == "zsScan" {
                parent.scan.request()
            }
        }

        @available(iOS 15.0, *)
        func webView(_ webView: WKWebView,
                     requestMediaCapturePermissionFor origin: WKSecurityOrigin,
                     initiatedByFrame frame: WKFrameInfo,
                     type: WKMediaCaptureType,
                     decisionHandler: @escaping (WKMediaCaptureDecisionType) -> Void) {
            let sameHost = origin.host == parent.url.host
            decisionHandler(type == .camera && sameHost ? .grant : .deny)
        }

        func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
            parent.progress = 1
            parent.failed = false
        }

        func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) {
            parent.failed = true
        }

        func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
            parent.failed = true
        }
    }
}

/* ---------------- scanner sheet ---------------- */

struct QRScannerView: View {
    var onFinish: (String?, String?) -> Void

    @StateObject private var model = ScannerModel()

    private let ink = Color(red: 4 / 255, green: 20 / 255, blue: 15 / 255)
    private let emerald = Color(red: 52 / 255, green: 211 / 255, blue: 153 / 255)

    var body: some View {
        ZStack {
            ink.ignoresSafeArea()

            if model.state == .running {
                CameraPreview(session: model.session)
                    .ignoresSafeArea()
                aim
            }

            VStack(spacing: 0) {
                header
                Spacer()
                if let message = model.message {
                    notice(message)
                }
                Spacer()
                Text("Frames stay on this device · demo only")
                    .font(.system(size: 11))
                    .foregroundColor(Color.white.opacity(0.4))
                    .padding(.bottom, 22)
            }
        }
        .onAppear { model.start() }
        .onDisappear { model.stop() }
        .onChange(of: model.detected) { value in
            if let value = value, !value.isEmpty {
                onFinish(value, nil)
            }
        }
    }

    private var header: some View {
        HStack(spacing: 12) {
            Button(action: { onFinish(nil, "cancelled") }) {
                Image(systemName: "xmark")
                    .font(.system(size: 14, weight: .semibold))
                    .foregroundColor(.white)
                    .frame(width: 32, height: 32)
                    .background(Color.white.opacity(0.1))
                    .clipShape(Circle())
            }
            VStack(alignment: .leading, spacing: 2) {
                Text("Scan to pay")
                    .font(.system(size: 17, weight: .semibold))
                    .foregroundColor(.white)
                Text("Point the camera at a QR code")
                    .font(.system(size: 12))
                    .foregroundColor(Color.white.opacity(0.55))
            }
            Spacer()
            Text("DEMO")
                .font(.system(size: 9, weight: .semibold))
                .tracking(1.2)
                .foregroundColor(emerald)
                .padding(.horizontal, 8)
                .padding(.vertical, 4)
                .overlay(Capsule().stroke(emerald.opacity(0.5), lineWidth: 1))
        }
        .padding(.horizontal, 20)
        .padding(.top, 18)
    }

    private var aim: some View {
        GeometryReader { geo in
            let side = min(geo.size.width, geo.size.height) * 0.62
            ZStack {
                RoundedRectangle(cornerRadius: 24)
                    .stroke(emerald, style: StrokeStyle(lineWidth: 3, lineCap: .round))
                    .frame(width: side, height: side)
                    .shadow(color: emerald.opacity(0.35), radius: 12)
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity)
        }
        .allowsHitTesting(false)
    }

    private func notice(_ message: String) -> some View {
        VStack(spacing: 14) {
            Image(systemName: "camera.metering.unknown")
                .font(.system(size: 28, weight: .light))
                .foregroundColor(emerald)
            Text(message)
                .font(.system(size: 14))
                .multilineTextAlignment(.center)
                .foregroundColor(Color.white.opacity(0.8))
                .padding(.horizontal, 36)
            if model.state == .denied {
                Button("Open Settings") { model.openSettings() }
                    .font(.system(size: 14, weight: .semibold))
                    .foregroundColor(ink)
                    .padding(.horizontal, 20)
                    .padding(.vertical, 10)
                    .background(emerald)
                    .clipShape(Capsule())
            }
            Button("Enter the code instead") { onFinish(nil, "unavailable") }
                .font(.system(size: 13, weight: .medium))
                .foregroundColor(emerald)
        }
        .padding(.horizontal, 24)
    }
}

final class ScannerModel: NSObject, ObservableObject, AVCaptureMetadataOutputObjectsDelegate {
    enum State: Equatable { case starting, running, denied, unavailable }

    @Published var state: State = .starting
    @Published var message: String?
    @Published var detected: String?

    let session = AVCaptureSession()
    private var configured = false
    private var handedOff = false

    func start() {
        switch AVCaptureDevice.authorizationStatus(for: .video) {
        case .authorized:
            configure()
        case .notDetermined:
            AVCaptureDevice.requestAccess(for: .video) { [weak self] granted in
                DispatchQueue.main.async {
                    guard let self = self else { return }
                    if granted { self.configure() } else { self.deny() }
                }
            }
        default:
            deny()
        }
    }

    func stop() {
        let session = self.session
        if session.isRunning {
            DispatchQueue.global(qos: .userInitiated).async { session.stopRunning() }
        }
    }

    func openSettings() {
        guard let url = URL(string: UIApplication.openSettingsURLString) else { return }
        UIApplication.shared.open(url)
    }

    private func deny() {
        state = .denied
        message = "Camera access is off for Bora. Allow it in Settings, or enter the code instead."
    }

    private func configure() {
        guard !configured else { resume(); return }
        configured = true

        guard let device = AVCaptureDevice.default(for: .video) else {
            state = .unavailable
            message = "No camera is available on this device. Enter the code instead."
            return
        }
        guard let input = try? AVCaptureDeviceInput(device: device), session.canAddInput(input) else {
            state = .unavailable
            message = "The camera couldn't start. Enter the code instead."
            return
        }

        session.beginConfiguration()
        session.addInput(input)
        let output = AVCaptureMetadataOutput()
        if session.canAddOutput(output) {
            session.addOutput(output)
            output.setMetadataObjectsDelegate(self, queue: .main)
            output.metadataObjectTypes = [.qr]
        }
        session.commitConfiguration()

        state = .running
        message = nil
        let session = self.session
        DispatchQueue.global(qos: .userInitiated).async {
            if !session.isRunning { session.startRunning() }
        }
    }

    private func resume() {
        state = .running
        message = nil
        let session = self.session
        DispatchQueue.global(qos: .userInitiated).async {
            if !session.isRunning { session.startRunning() }
        }
    }

    func metadataOutput(_ output: AVCaptureMetadataOutput,
                        didOutput metadataObjects: [AVMetadataObject],
                        from connection: AVCaptureConnection) {
        guard !handedOff else { return }
        guard let object = metadataObjects.first as? AVMetadataMachineReadableCodeObject,
              let value = object.stringValue, !value.isEmpty else { return }
        handedOff = true
        let session = self.session
        DispatchQueue.global(qos: .userInitiated).async { session.stopRunning() }
        detected = value
    }
}

final class CameraPreviewView: UIView {
    override class var layerClass: AnyClass { AVCaptureVideoPreviewLayer.self }
    var previewLayer: AVCaptureVideoPreviewLayer { layer as! AVCaptureVideoPreviewLayer }
}

struct CameraPreview: UIViewRepresentable {
    let session: AVCaptureSession

    func makeUIView(context: Context) -> CameraPreviewView {
        let view = CameraPreviewView()
        view.backgroundColor = .black
        view.previewLayer.session = session
        view.previewLayer.videoGravity = .resizeAspectFill
        view.previewLayer.connection?.videoOrientation = .portrait
        return view
    }

    func updateUIView(_ uiView: CameraPreviewView, context: Context) {
        if uiView.previewLayer.session !== session {
            uiView.previewLayer.session = session
        }
    }
}
