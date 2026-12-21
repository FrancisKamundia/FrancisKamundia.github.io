"""Payment rail adapters.

`MockRail` simulates a mobile-money provider so the API, ledger and webhook
paths can be exercised end to end without credentials. Replace it with a
`DarajaRail` (Safaricom M-Pesa: STK Push, C2B, B2C) implementing the same
three methods - nothing else in the app needs to change.
"""
import secrets

RAILS = ("mpesa", "airtel", "card", "bank", "paypal", "pesapal", "crypto")

PROVIDER_FOR_RAIL = {
    "mpesa": "safaricom-mpesa",
    "airtel": "airtel-money",
    "card": "card-psp",
    "bank": "bank-transfer",
    "paypal": "paypal",
    "pesapal": "pesapal",
    "crypto": "demo-crypto",
}


class MockRail:
    name = "mock"

    def create_payment(self, rail, amount_minor, currency, phone, description):
        """Ask the provider to collect/pay. Real rails return a pending txn."""
        provider = PROVIDER_FOR_RAIL[rail]
        ref = "MOCK-" + secrets.token_hex(8).upper()
        return {
            "provider": provider,
            "provider_ref": ref,
            "status": "pending",
            "receipt": None,
        }

    def receipt_for(self, provider_ref):
        return "Q" + provider_ref.replace("MOCK-", "")[:9]


rail_client = MockRail()
