import sys
import re

def solve():
    raw_input = sys.stdin.read().strip()
    if not raw_input: return
    try:
        s_match = re.search(r's\s*=\s*["\'](.*?)["\']', raw_input)
        s = s_match.group(1) if s_match else raw_input.split(',')[0].strip()

        n_match = re.search(r'numRows\s*=\s*(\d+)', raw_input)
        numRows = int(n_match.group(1)) if n_match else 1
    except Exception:
        lines = raw_input.split()
        s = lines[0] if lines else ""
        numRows = int(lines[1]) if len(lines) > 1 else 1

    if numRows == 1 or numRows >= len(s):
        print(s); return

    rows = [""] * numRows
    current_row, going_down = 0, False

    for char in s:
        rows[current_row] += char
        if current_row == 0 or current_row == numRows - 1:
            going_down = not going_down
        current_row += 1 if going_down else -1

    print("".join(rows))

if __name__ == '__main__':
    solve()