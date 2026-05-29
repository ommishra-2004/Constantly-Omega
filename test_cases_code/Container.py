import sys
import json

def solve():
    raw_data = sys.stdin.read().strip()
    if not raw_data: return
    try:
        start_idx = raw_data.find('[')
        end_idx = raw_data.rfind(']')
        if start_idx != -1 and end_idx != -1:
            height = json.loads(raw_data[start_idx:end_idx+1])
        else:
            height = list(map(int, raw_data.split()))
            
        left, right, max_water = 0, len(height) - 1, 0
        while left < right:
            current_area = min(height[left], height[right]) * (right - left)
            if current_area > max_water: max_water = current_area
            if height[left] < height[right]: left += 1
            else: right -= 1
        print(max_water)
    except Exception:
        pass

if __name__ == '__main__':
    solve()