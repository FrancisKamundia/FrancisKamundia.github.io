package com.kijanicoop.bora

import android.Manifest
import android.annotation.SuppressLint
import android.app.Activity
import android.content.Intent
import android.content.pm.ApplicationInfo
import android.content.pm.PackageManager
import android.graphics.Color
import android.net.Uri
import android.os.Bundle
import android.view.KeyEvent
import android.webkit.JavascriptInterface
import android.webkit.PermissionRequest
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import com.google.android.gms.mlkit.barcode.GmsBarcodeScanner
import com.google.android.gms.mlkit.barcode.GmsBarcodeScannerOptions
import com.google.android.gms.mlkit.barcode.GmsBarcodeScanning
import com.google.mlkit.vision.barcode.common.Barcode
import org.json.JSONObject

class MainActivity : Activity() {

    private lateinit var web: WebView
    private var scanner: GmsBarcodeScanner? = null
    private var pendingWebPermission: PermissionRequest? = null
    private var filePathCallback: ValueCallback<Array<Uri>>? = null

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        val home = getString(R.string.app_url)
        web = WebView(this).apply {
            setBackgroundColor(Color.parseColor("#04140F"))
            settings.apply {
                javaScriptEnabled = true
                domStorageEnabled = true
                cacheMode = WebSettings.LOAD_DEFAULT
                mediaPlaybackRequiresUserGesture = false
                allowFileAccess = false
                // The statement file chooser hands back content:// URIs; the
                // WebView must be allowed to read them or the upload stalls.
                allowContentAccess = true
                mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW
                userAgentString = "$userAgentString Bora/3.5.0"
            }
            webViewClient = object : WebViewClient() {
                override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
                    val url: Uri = request.url
                    if (url.host == Uri.parse(home).host) return false
                    try {
                        startActivity(Intent(Intent.ACTION_VIEW, url))
                    } catch (e: Exception) {
                        // No app handles this scheme; keep the page where it is.
                    }
                    return true
                }
            }
            webChromeClient = object : WebChromeClient() {
                override fun onPermissionRequest(request: PermissionRequest) {
                    val video = request.resources.contains(PermissionRequest.RESOURCE_VIDEO_CAPTURE)
                    if (!video) {
                        request.deny()
                        return
                    }
                    if (checkSelfPermission(Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED) {
                        request.grant(arrayOf(PermissionRequest.RESOURCE_VIDEO_CAPTURE))
                    } else {
                        pendingWebPermission = request
                        requestPermissions(arrayOf(Manifest.permission.CAMERA), CAMERA_REQUEST)
                    }
                }

                override fun onPermissionRequestCanceled(request: PermissionRequest) {
                    if (pendingWebPermission === request) pendingWebPermission = null
                }

                /* The reconciliation workbench uploads a statement with an
                   <input type="file">. Without this the picker never opens. */
                override fun onShowFileChooser(
                    view: WebView?,
                    callback: ValueCallback<Array<Uri>>?,
                    params: WebChromeClient.FileChooserParams?
                ): Boolean {
                    filePathCallback?.onReceiveValue(null)
                    filePathCallback = callback
                    val intent = params?.createIntent() ?: Intent(Intent.ACTION_GET_CONTENT).apply {
                        addCategory(Intent.CATEGORY_OPENABLE)
                        type = "*/*"
                    }
                    return try {
                        startActivityForResult(Intent.createChooser(intent, "Select a statement"), FILE_CHOOSER_REQUEST)
                        true
                    } catch (e: Exception) {
                        filePathCallback = null
                        false
                    }
                }
            }
            addJavascriptInterface(ScanBridge(), "ZsNative")
            if ((applicationInfo.flags and ApplicationInfo.FLAG_DEBUGGABLE) != 0) {
                WebView.setWebContentsDebuggingEnabled(true)
            }
            if (savedInstanceState == null || restoreState(savedInstanceState) == null) loadUrl(home)
        }
        setContentView(web)
    }

    override fun onRequestPermissionsResult(
        requestCode: Int,
        permissions: Array<out String>,
        grantResults: IntArray
    ) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults)
        if (requestCode != CAMERA_REQUEST) return
        val request = pendingWebPermission ?: return
        pendingWebPermission = null
        val granted = grantResults.isNotEmpty() && grantResults[0] == PackageManager.PERMISSION_GRANTED
        if (granted) request.grant(arrayOf(PermissionRequest.RESOURCE_VIDEO_CAPTURE))
        else request.deny()
    }

    /* Bridge exposed to the page as window.ZsNative. The web layer calls
       ZsNative.scan(title) and receives the result through ZS.onNativeScan. */
    inner class ScanBridge {
        @JavascriptInterface
        fun scan(title: String?) {
            runOnUiThread {
                val client = scannerOrNull()
                if (client == null) {
                    deliver(null, "unavailable")
                    return@runOnUiThread
                }
                try {
                    client.startScan()
                        .addOnSuccessListener { barcode -> deliver(barcode.rawValue, null) }
                        .addOnCanceledListener { deliver(null, "cancelled") }
                        .addOnFailureListener { deliver(null, "unavailable") }
                } catch (e: Exception) {
                    deliver(null, "unavailable")
                }
            }
        }

        @JavascriptInterface
        fun hasScanner(): Boolean = scannerOrNull() != null
    }

    private fun scannerOrNull(): GmsBarcodeScanner? {
        scanner?.let { return it }
        return try {
            GmsBarcodeScanning.getClient(
                this,
                GmsBarcodeScannerOptions.Builder()
                    .setBarcodeFormats(Barcode.FORMAT_QR_CODE)
                    .enableAutoZoom()
                    .build()
            ).also { scanner = it }
        } catch (e: Exception) {
            null
        }
    }

    private fun deliver(value: String?, reason: String?) {
        if (!this::web.isInitialized) return
        val js = "window.ZS&&window.ZS.onNativeScan(" +
            JSONObject.quote(value) + "," + JSONObject.quote(reason) + ");"
        web.post { web.evaluateJavascript(js, null) }
    }

    override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
        if (requestCode == FILE_CHOOSER_REQUEST) {
            val callback = filePathCallback
            filePathCallback = null
            if (callback == null) return
            if (resultCode != RESULT_OK || data == null) {
                callback.onReceiveValue(null)
                return
            }
            val uris = ArrayList<Uri>()
            data.data?.let { uris.add(it) }
            data.clipData?.let { clip ->
                for (i in 0 until clip.itemCount) clip.getItemAt(i)?.uri?.let { uris.add(it) }
            }
            callback.onReceiveValue(if (uris.isEmpty()) null else uris.toTypedArray())
            return
        }
        super.onActivityResult(requestCode, resultCode, data)
    }

    override fun onSaveInstanceState(outState: Bundle) {
        super.onSaveInstanceState(outState)
        web.saveState(outState)
    }

    override fun onKeyDown(keyCode: Int, event: KeyEvent?): Boolean {
        if (keyCode == KeyEvent.KEYCODE_BACK && web.canGoBack()) {
            web.goBack()
            return true
        }
        return super.onKeyDown(keyCode, event)
    }

    override fun onDestroy() {
        web.destroy()
        super.onDestroy()
    }

    private companion object {
        const val CAMERA_REQUEST = 4107
        const val FILE_CHOOSER_REQUEST = 4108
    }
}
