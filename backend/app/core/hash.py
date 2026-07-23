import hashlib
from datetime import date


def _s(val: str | None, length: int = 0) -> str:
    if not val:
        return ""
    s = val.strip().lower()
    return s[:length] if length > 0 else s


def compute_uniqueness_hash(
    customer_name: str | None = None,
    complaint_source: str | None = None,
    product_name: str | None = None,
    batch_number: str | None = None,
    affected_quantity: str | None = None,
    manufacturing_date: date | str | None = None,
    expiry_date: date | str | None = None,
) -> str:
    raw = "|".join([
        _s(customer_name, 4),
        _s(complaint_source, 2),
        _s(product_name, 5),
        _s(batch_number),
        _s(affected_quantity),
        _s(str(manufacturing_date)) if manufacturing_date else "",
        _s(str(expiry_date)) if expiry_date else "",
    ])
    return hashlib.sha256(raw.encode("utf-8")).hexdigest()
