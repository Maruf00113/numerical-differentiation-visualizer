
function buildDifferenceTable(yValues) {
    const table = [yValues];

    while (table[table.length - 1].length > 1) {
        const previous = table[table.length - 1];
        const next = [];

        for (let i = 0; i < previous.length - 1; i++) {
            next.push(previous[i + 1] - previous[i]);
        }

        table.push(next);
    }

    return table;
}


// Calculate derivative directly using Newton Backward formula
function calculateDerivative(table, u) {
    let derivative = 0;
    let factorial = 1;

    for (let k = 1; k < table.length; k++) {
        factorial *= k;

        let sum = 0;

        for (let j = 0; j < k; j++) {
            let product = 1;

            for (let m = 0; m < k; m++) {
                if (m !== j) {
                    product *= (u + m);
                }
            }

            sum += product;
        }

        const lastIndex = table[k].length - 1;

        derivative += table[k][lastIndex] * sum / factorial;
    }

    return derivative;
}


function newtonBackward({ xValues, yValues, x }) {
    if (!Array.isArray(xValues) || !Array.isArray(yValues) ||
        xValues.length !== yValues.length || xValues.length < 2) {
        throw new Error('Provide at least two matching x and y values');
    }

    if (!Number.isFinite(x) ||
        !xValues.every(Number.isFinite) ||
        !yValues.every(Number.isFinite)) {
        throw new Error('All values must be finite numbers');
    }

    const points = xValues.map((xi, i) => ({
        x: xi,
        y: yValues[i]
    })).sort((a, b) => a.x - b.x);

    const xs = points.map(p => p.x);
    const ys = points.map(p => p.y);

    // Reject duplicate x values
    for (let i = 1; i < xs.length; i++) {
        if (xs[i] === xs[i - 1]) {
            throw new Error('Duplicate x values are not allowed');
        }
    }

    const h = xs[1] - xs[0];

    // Check equal spacing
    for (let i = 0; i < xs.length; i++) {
        const expected = xs[0] + i * h;
        const tolerance = 1e-9 * Math.max(1, Math.abs(expected));

        if (Math.abs(xs[i] - expected) > tolerance) {
            throw new Error('Newton Backward requires equally spaced data');
        }
    }

    // Prevent extrapolation
    if (x < xs[0] || x > xs[xs.length - 1]) {
        throw new Error('Evaluation point is outside the data range');
    }

    const xn = xs[xs.length - 1];
    const u = (x - xn) / h;

    // Build difference table
    const differenceTable = buildDifferenceTable(ys);

    // Calculate derivative with respect to u
    const derivativeU = calculateDerivative(differenceTable, u);

    // Convert derivative with respect to u into derivative with respect to x
    const derivative = derivativeU / h;

    return {
        method: 'Newton Backward Interpolation',
        x,
        xn,
        h,
        u,
        derivative,
        differenceTable
    };
}

module.exports = newtonBackward;
