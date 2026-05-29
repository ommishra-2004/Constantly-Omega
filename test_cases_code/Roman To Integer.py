import sys
import re

def solve():
    raw_input = sys.stdin.read().strip()
    if not raw_input: return
    try:
        match = re.search(r'[IVXLCDM]+', raw_input, re.IGNORECASE)
        if not match: return
        s = match.group(0).upper()

        roman_map = {'I': 1, 'V': 5, 'X': 10, 'L': 50, 'C': 100, 'D': 500, 'M': 1000}
        total, n = 0, len(s)
        
        for i in range(n):
            current_val = roman_map[s[i]]
            if i + 1 < n and current_val < roman_map[s[i+1]]:
                total -= current_val
            else:
                total += current_val
        print(total)
    except Exception:
        pass

if __name__ == '__main__':
    solve()