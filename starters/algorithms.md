# Algorithms by pattern
> Ten patterns that cover most interview problems. Learn the shape first, then solve without notes.

## Linear structures #arrays
### Two pointers and windows
- Trace two pointers on a sorted array by hand, then code pair-sum ~40m !light ^pointers [guide](https://usaco.guide/silver/two-pointers)
- Remove duplicates in place, and explain the loop invariant ~30m !light
- Longest substring without repeats, using a sliding window ~50m after:pointers ^window
- Smallest window containing a set of characters ~75m !deep after:window
### Prefix sums and hashing
- Build prefix sums and answer range queries in constant time ~35m !light ^prefix
- Count subarrays with a given sum using a hash map ~50m after:prefix
- Implement a hash map with chaining and resizing ~90m !deep
### Stacks and queues
- Validate nested brackets, then list every edge case you missed ~30m !light ^stack
- Next greater element with a monotonic stack ~50m after:stack ^mono
- Largest rectangle in a histogram ~75m !deep after:mono

## Search and order #search
### Binary search
- Write binary search from memory with one loop invariant ~30m !light ^bs
- Find first and last position of a value ~40m after:bs
- Binary search on the answer: minimum capacity to ship in D days ~60m !deep after:bs
### Sorting and heaps
- Implement merge sort and count inversions ~60m
- Implement a binary heap with push and pop ~60m ^heap [visualisation](https://visualgo.net/en/heap)
- Merge k sorted lists ~50m after:heap
- Interval merging and minimum meeting rooms ~55m

## Trees and graphs #graphs
### Trees
- Write all three depth-first traversals, recursive and iterative ~50m ^dfs
- Level-order traversal and right-side view ~40m
- Lowest common ancestor, with a proof of why it works ~55m after:dfs
- Validate and repair a binary search tree ~70m !deep after:dfs
### Graphs
- Count islands with both BFS and DFS, then compare memory ~50m after:dfs ^bfs
- Topological order and cycle detection ~60m after:bfs ^topo
- Dijkstra with a heap, and one case where it fails ~75m !deep after:bfs
- Union-find with path compression ~50m

## Recursion and state #dynamic
### Backtracking
- Generate subsets and permutations, drawing the decision tree first ~50m ^back
- N-Queens with pruning ~75m !deep after:back
### Dynamic programming
- Climbing stairs four ways: recursion, memo, table, two variables ~45m !light ^dp
- Coin change, stating the recurrence in words before coding ~55m after:dp
- Longest increasing subsequence in quadratic, then n log n ~80m !deep after:dp
- Edit distance, then reconstruct the edits ~80m !deep after:dp

## Under pressure #mocks
### Timed sets
- Two unseen medium problems in 60 minutes, spoken aloud ~60m
- Redo your three weakest problems from an empty file ~75m !deep
- Explain one solution in writing to someone who has not seen it ~40m !light
