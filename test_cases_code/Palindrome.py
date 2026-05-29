import sys
import re

def solve():
    raw_input = sys.stdin.read().strip()
    if not raw_input: return
    try:
        match = re.search(r'-?\d+', raw_input)
        if not match: return
        x = int(match.group(0))

        if x < 0 or (x % 10 == 0 and x != 0):
            print("false"); return

        reverted_half = 0
        while x > reverted_half:
            reverted_half = reverted_half * 10 + (x % 10)
            x //= 10

        if x == reverted_half or x == reverted_half // 10:
            print("true")
        else:
            print("false")
    except Exception:
        pass

if __name__ == '__main__':
    solve()