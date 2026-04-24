const express = require("express");
const cors = require("cors");

const app = express();
app.use(cors());
app.use(express.json());

function isValidEdge(edge) {
    const trimmed = edge.trim();
    return /^[A-Z]->[A-Z]$/.test(trimmed) && trimmed[0] !== trimmed[3];
}

function buildTree(node, graph, visited, stack) {
    if (stack.has(node)) return { cycle: true };

    stack.add(node);
    visited.add(node);

    let subtree = {};
    let depth = 1;

    if (graph[node]) {
        for (let child of graph[node]) {
            const result = buildTree(child, graph, visited, new Set(stack));

            if (result.cycle) return { cycle: true };

            subtree[child] = result.tree;
            depth = Math.max(depth, 1 + result.depth);
        }
    }

    return { tree: subtree, depth };
}

app.post("/bfhl", (req, res) => {
    const input = req.body.data || [];

    let validEdges = [];
    let invalid_entries = [];
    let duplicate_edges = [];
    let seen = new Set();

    input.forEach(edge => {
        if (!isValidEdge(edge)) {
            invalid_entries.push(edge);
        } else {
            const trimmed = edge.trim();
            if (seen.has(trimmed)) {
                if (!duplicate_edges.includes(trimmed)) {
                    duplicate_edges.push(trimmed);
                }
            } else {
                seen.add(trimmed);
                validEdges.push(trimmed);
            }
        }
    });

    let graph = {};
    let childSet = new Set();

    validEdges.forEach(edge => {
        const [parent, child] = edge.split("->");
        if (!graph[parent]) graph[parent] = [];
        graph[parent].push(child);
        childSet.add(child);
    });

    let allNodes = new Set([
        ...Object.keys(graph),
        ...Array.from(childSet)
    ]);

    let visitedGlobal = new Set();
    let hierarchies = [];
    let total_cycles = 0;
    let total_trees = 0;
    let largest_tree_root = "";
    let maxDepth = 0;

    for (let node of allNodes) {
        if (visitedGlobal.has(node)) continue;

        let component = new Set();

        function dfs(n) {
            if (component.has(n)) return;
            component.add(n);

            if (graph[n]) {
                graph[n].forEach(child => dfs(child));
            }

            for (let parent in graph) {
                if (graph[parent].includes(n)) dfs(parent);
            }
        }

        dfs(node);

        component.forEach(n => visitedGlobal.add(n));

        let roots = [...component].filter(n => !childSet.has(n));
        let root = roots.length > 0 ? roots.sort()[0] : [...component].sort()[0];

        const result = buildTree(root, graph, new Set(), new Set());

        if (result.cycle) {
            hierarchies.push({
                root: root,
                tree: {},
                has_cycle: true
            });
            total_cycles++;
        } else {
            hierarchies.push({
                root: root,
                tree: { [root]: result.tree },
                depth: result.depth
            });
            total_trees++;

            if (
                result.depth > maxDepth ||
                (result.depth === maxDepth && root < largest_tree_root)
            ) {
                maxDepth = result.depth;
                largest_tree_root = root;
            }
        }
    }

    res.json({
        user_id: "shaurya_18032004", 
        email_id: "sb6376@srmist.edu.in",
        college_roll_number: "RA2311029010043",
        hierarchies,
        invalid_entries,
        duplicate_edges,
        summary: {
            total_trees,
            total_cycles,
            largest_tree_root
        }
    });
});

app.get("/", (req, res) => {
    res.send("API is running");
});

app.listen(3000, () => console.log("Server running on port 3000"));