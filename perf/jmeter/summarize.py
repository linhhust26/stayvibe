"""Summarize JMeter CSV listeners without treating a classified business 409 as an error."""
import argparse
import collections
import csv
import math
from pathlib import Path


def percentile(values: list[int], fraction: float) -> int:
    return values[max(0, math.ceil(len(values) * fraction) - 1)]


def summarize(path: Path) -> dict:
    with path.open(encoding="utf-8-sig", newline="") as handle:
        rows = list(csv.DictReader(handle))
    if not rows:
        raise ValueError(f"{path}: no samples")
    times = sorted(int(row["elapsed"]) for row in rows)
    start = min(int(row["timeStamp"]) for row in rows)
    end = max(int(row["timeStamp"]) + int(row["elapsed"]) for row in rows)
    errors = sum(row["success"].lower() != "true" for row in rows)
    statuses = collections.Counter(row["responseCode"] for row in rows)
    duration = (end - start) / 1000
    return {
        "run": path.stem, "requests": len(rows), "duration_s": round(duration, 2),
        "average_ms": round(sum(times) / len(times), 2),
        "median_ms": percentile(times, 0.50), "p95_ms": percentile(times, 0.95), "p99_ms": percentile(times, 0.99),
        "requests_s": round(len(rows) / max(duration, 0.001), 2), "errors": errors,
        "error_rate_pct": round(100 * errors / len(rows), 2),
        "business_409": sum(row["success"].lower() == "true" and row["responseCode"] == "409" for row in rows),
        "status_counts": " ".join(f"{status}={count}" for status, count in sorted(statuses.items())),
    }


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path)
    parser.add_argument("results", type=Path, nargs="+")
    options = parser.parse_args()
    rows = [summarize(path) for path in options.results]
    with options.output.open("w", encoding="utf-8", newline="") as handle:
        writer = csv.DictWriter(handle, fieldnames=list(rows[0]))
        writer.writeheader()
        writer.writerows(rows)


if __name__ == "__main__":
    main()
