"""
judge_api.py — Piston API integration for DevDuel.

Handles code submission, execution against test cases, and result evaluation
via a locally-deployed Piston code execution engine.

Piston docs: https://github.com/engineer-man/piston
"""
from __future__ import annotations

import asyncio
import os
from typing import Callable, Dict, List, Optional

import httpx

# ── Piston Configuration ─────────────────────────────────────────────
# Local Piston instance (Docker). No API keys needed.
PISTON_BASE_URL = os.environ.get("PISTON_URL", "http://localhost:2000")

# Language mappings for Piston
# Format: { display_name: (piston_language, piston_version) }
LANGUAGE_MAP: Dict[str, tuple] = {
    "python":     ("python",      "3.10.0"),
    "javascript": ("javascript",  "18.15.0"),
    "java":       ("java",        "15.0.2"),
    "cpp":        ("c++",         "10.2.0"),
    "c":          ("c",           "10.2.0"),
}

# Shared HTTP client — reuse connections across submissions
_http_client: Optional[httpx.AsyncClient] = None


async def close_client():
    """Close the shared HTTP client on server shutdown."""
    global _http_client
    if _http_client and not _http_client.is_closed:
        await _http_client.aclose()
        _http_client = None


async def _get_client() -> httpx.AsyncClient:
    """Lazy-initialize a shared async HTTP client for connection pooling."""
    global _http_client
    if _http_client is None or _http_client.is_closed:
        _http_client = httpx.AsyncClient(
            timeout=30.0,
            limits=httpx.Limits(max_connections=20, max_keepalive_connections=10),
        )
    return _http_client


async def submit_code(
    source_code: str,
    language: str,
    stdin: str,
    expected_output: str,
) -> dict:
    """
    Submit code to Piston for a single test case.

    Returns a dict with:
      - status: {"id": int, "description": str}
      - stdout: str | None
      - stderr: str | None
      - compile_output: str | None
      - passed: bool
    """
    lang_info = LANGUAGE_MAP.get(language.lower())
    if lang_info is None:
        return {
            "status": {"id": -1, "description": "Unsupported language"},
            "stdout": None,
            "stderr": "Language '{}' is not supported. Available: {}".format(
                language, ", ".join(LANGUAGE_MAP.keys())
            ),
            "compile_output": None,
            "passed": False,
        }

    piston_lang, piston_version = lang_info

    payload = {
        "language": piston_lang,
        "version": piston_version,
        "files": [
            {"content": source_code}
        ],
        "stdin": stdin,
        "run_timeout": 3000,        # 3 seconds (Piston's configured max)
        "compile_timeout": 10000,   # 10 seconds (Piston's configured max)
    }

    client = await _get_client()

    try:
        response = await client.post(
            "{}/api/v2/execute".format(PISTON_BASE_URL),
            json=payload,
        )

        if response.status_code != 200:
            return {
                "status": {"id": -1, "description": "Piston API error"},
                "stdout": None,
                "stderr": "HTTP {}: {}".format(response.status_code, response.text),
                "compile_output": None,
                "passed": False,
            }

        result = response.json()
    except httpx.TimeoutException:
        return {
            "status": {"id": -1, "description": "Timeout"},
            "stdout": None,
            "stderr": "Piston request timed out after 30s.",
            "compile_output": None,
            "passed": False,
        }
    except Exception as e:
        return {
            "status": {"id": -1, "description": "Network error"},
            "stdout": None,
            "stderr": str(e),
            "compile_output": None,
            "passed": False,
        }

    # Extract results from Piston response
    run_result = result.get("run", {})
    compile_result = result.get("compile", {})

    stdout = (run_result.get("stdout") or "").rstrip("\n")
    stderr = run_result.get("stderr") or ""
    compile_output = compile_result.get("stderr") or compile_result.get("stdout") or None
    exit_code = run_result.get("code", -1)
    run_signal = run_result.get("signal")
    run_message = run_result.get("message")
    run_status = run_result.get("status")  # TO, RE, SG, etc.

    # Determine status description
    if run_status == "TO":
        status_desc = "Time Limit Exceeded"
        status_id = 5
    elif run_status == "SG" or run_signal:
        status_desc = "Runtime Error (Signal: {})".format(run_signal)
        status_id = 11
    elif run_status == "RE" or exit_code != 0:
        status_desc = "Runtime Error"
        status_id = 11
    elif compile_output and compile_result.get("code", 0) != 0:
        status_desc = "Compilation Error"
        status_id = 6
    else:
        # Compare output
        actual = stdout.strip()
        expected = expected_output.strip()
        if actual == expected:
            status_desc = "Accepted"
            status_id = 3
        else:
            status_desc = "Wrong Answer"
            status_id = 4

    passed = status_id == 3

    return {
        "status": {"id": status_id, "description": status_desc},
        "stdout": stdout,
        "stderr": stderr if stderr else None,
        "compile_output": compile_output,
        "passed": passed,
    }


async def _submit_single_test_case(
    source_code: str,
    language: str,
    tc: dict,
    index: int,
    on_progress: Optional[Callable] = None,
) -> dict:
    """Submit a single test case and optionally call progress callback."""
    stdin = tc["input"]
    expected = tc["expected_output"].strip()

    result = await submit_code(source_code, language, stdin, expected)
    result["test_case_index"] = index
    result["input"] = tc["input"]
    result["expected_output"] = expected

    # Fire progress callback if provided (for live streaming to frontend)
    if on_progress:
        await on_progress(result, index)

    return result


async def run_all_test_cases(
    source_code: str,
    language: str,
    test_cases: List[dict],
    on_progress: Optional[Callable] = None,
) -> dict:
    """
    Execute code against ALL test cases concurrently.

    Uses asyncio.gather() to run submissions in parallel instead of
    sequentially, dramatically reducing total latency.

    Args:
        source_code: The user's source code.
        language: Programming language identifier.
        test_cases: List of test case dicts with 'input' and 'expected_output'.
        on_progress: Optional async callback(result, index) called as each
                     test case completes — enables live streaming to frontend.

    Returns:
      - all_passed: bool
      - total: int
      - passed_count: int
      - results: list of per-test-case results
    """
    # Launch all submissions concurrently
    tasks = [
        _submit_single_test_case(source_code, language, tc, i, on_progress)
        for i, tc in enumerate(test_cases)
    ]
    results = await asyncio.gather(*tasks, return_exceptions=True)

    # Handle any exceptions that leaked through
    processed = []
    passed_count = 0
    for i, r in enumerate(results):
        if isinstance(r, Exception):
            r = {
                "status": {"id": -1, "description": "Internal error"},
                "stdout": None,
                "stderr": str(r),
                "compile_output": None,
                "passed": False,
                "test_case_index": i,
                "input": test_cases[i]["input"],
                "expected_output": test_cases[i]["expected_output"].strip(),
            }
        if r.get("passed"):
            passed_count += 1
        processed.append(r)

    # Sort by test_case_index to maintain order
    processed.sort(key=lambda x: x.get("test_case_index", 0))

    return {
        "all_passed": passed_count == len(test_cases),
        "total": len(test_cases),
        "passed_count": passed_count,
        "results": processed,
    }
