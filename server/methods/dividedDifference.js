
function buildDifferenceTable(xs, ys) {
    const table = [ys];

    for (let order = 1; order < xs.length; order++) {
        const previous = table[order - 1];
        const current = [];

        for (let i = 0; i < previous.length - 1; i++) {
            const denominator = xs[i + order] - xs[i];

            current.push(
                (previous[i + 1] - previous[i]) / denominator
            );
        }

        table.push(current);
    }

    return table;
}


// Calculate derivative directly using Newton Divided Difference
function calculateDerivative(table, xs, x) {
    let derivative = 0;

    for (let k = 1; k < xs.length; k++) {
        let sum = 0;

        for (let j = 0; j < k; j++) {
            let product = 1;

            for (let m = 0; m < k; m++) {
                if (m !== j) {
                    product *= (x - xs[m]);
                }
            }

            sum += product;
        }

        derivative += table[k][0] * sum;
    }

    return derivative;
}


function dividedDifference({
    xValues,
    yValues,
    x,
    nodeCount
}) {
    if (!Array.isArray(xValues) || !Array.isArray(yValues) ||
        xValues.length !== yValues.length || xValues.length < 2) {
        throw new Error('Provide at least two matching x and y values');
    }

    if (!Number.isFinite(x) ||
        !xValues.every(Number.isFinite) ||
        !yValues.every(Number.isFinite)) {
        throw new Error('All values must be finite numbers');
    }

    if (nodeCount === undefined) nodeCount = xValues.length;

    if (!Number.isInteger(nodeCount) ||
        nodeCount < 2 || nodeCount > xValues.length) {
        throw new Error('Invalid node count');
    }

    const points = xValues.map((xi, i) => ({
        x: xi,
        y: yValues[i]
    })).sort((a, b) => a.x - b.x);

    const allX = points.map(p => p.x);
    const allY = points.map(p => p.y);

    // Reject duplicate x values
    for (let i = 1; i < allX.length; i++) {
        if (allX[i] === allX[i - 1]) {
            throw new Error('Duplicate x values are not allowed');
        }
    }

    // Prevent extrapolation
    if (x < allX[0] || x > allX[allX.length - 1]) {
        throw new Error('Evaluation point is outside the data range');
    }

    // Select consecutive nodes around x
    let left = Math.max(0, allX.length - 2);

    for (let i = 0; i < allX.length - 1; i++) {
        if (allX[i] <= x && x <= allX[i + 1]) {
            left = i;
            break;
        }
    }

    let start = left - Math.floor((nodeCount - 1) / 2);
    start = Math.max(0, Math.min(start, allX.length - nodeCount));

    const selected = points.slice(start, start + nodeCount);

    const xs = selected.map(p => p.x);
    const ys = selected.map(p => p.y);

    // Build divided difference table
    const differenceTable = buildDifferenceTable(xs, ys);

    // Calculate derivative directly
    const derivative = calculateDerivative(
        differenceTable,
        xs,
        x
    );

    return {
        method: 'Newton Divided Difference',
        x,
        x0: xs[0],
        nodeCount,
        derivative,
        selectedNodes: selected,
        dividedDifferenceTable: differenceTable
    };
}

module.exports = dividedDifference;
