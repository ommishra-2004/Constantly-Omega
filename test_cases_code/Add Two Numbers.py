import sys
import re

def solve():
    raw_input = sys.stdin.read().strip()
    if not raw_input: return
    try:
        arrays = re.findall(r'\[[^\]]*\]', raw_input)
        if len(arrays) < 2: return
            
        l1 = [int(x) for x in re.findall(r'\d+', arrays[0])]
        l2 = [int(x) for x in re.findall(r'\d+', arrays[1])]

        ans, carry, i, j = [], 0, 0, 0

        while i < len(l1) or j < len(l2) or carry:
            d1 = l1[i] if i < len(l1) else 0
            d2 = l2[j] if j < len(l2) else 0
            total = d1 + d2 + carry
            carry = total // 10
            ans.append(total % 10)
            i += 1; j += 1

        print("[" + ",".join(map(str, ans)) + "]")
    except Exception:
        pass

if __name__ == '__main__':
    solve()