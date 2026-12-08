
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


function factorial(n) {
    let result = 1;

    for (let i = 2; i <= n; i++) {
        result *= i;
    }

    return result;
}


// Calculate the derivative of a product of factors
function differentiateProduct(factors, u) {
    let derivative = 0;

    for (let i = 0; i < factors.length; i++) {
        let product = factors[i].derivative(u);

        for (let j = 0; j < factors.length; j++) {
            if (i !== j) {
                product *= factors[j].value(u);
            }
        }

        derivative += product;
    }

    return derivative;
}


// Calculate derivative directly using Stirling formula
function calculateDerivative(table, m, u) {
    let derivative = 0;

    for (let order = 1; order < table.length; order++) {
        let difference;
        let factors = [];

        if (order % 2 === 1) {
            // Odd-order differences use the average of two values
            const r = (order - 1) / 2;

            const left = table[order][m - r - 1];
            const right = table[order][m - r];

            if (left === undefined || right === undefined) break;

            difference = (left + right) / 2;

            factors.push({
                value: u => u,
                derivative: () => 1
            });

            for (let j = 1; j <= r; j++) {
                factors.push({
                    value: u => u * u - j * j,
                    derivative: u => 2 * u
                });
            }

        } else {
            // Even-order differences use one central value
            const r = order / 2;

            difference = table[order][m - r];

            if (difference === undefined) break;

            factors.push({
                value: u => u * u,
                derivative: u => 2 * u
            });

            for (let j = 1; j < r; j++) {
                factors.push({
                    value: u => u * u - j * j,
                    derivative: u => 2 * u
                });
            }
        }

        const basisDerivative = differentiateProduct(factors, u);

        derivative += difference * basisDerivative / factorial(order);
    }

    return derivative;
}


function stirling({ xValues, yValues, x }) {
    if (!Array.isArray(xValues) || !Array.isArray(yValues) ||
        xValues.length !== yValues.length || xValues.length < 3) {
        throw new Error('Provide at least three matching x and y values');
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
            throw new Error('Stirling requires equally spaced data');
        }
    }

    // Prevent extrapolation
    if (x < xs[0] || x > xs[xs.length - 1]) {
        throw new Error('Evaluation point is outside the data range');
    }

    // Select the central origin
    const m = Math.floor((xs.length - 1) / 2);

    const x0 = xs[m];
    const u = (x - x0) / h;

    // Build difference table
    const differenceTable = buildDifferenceTable(ys);

    // Calculate derivative with respect to u
    const derivativeU = calculateDerivative(differenceTable, m, u);

    // Convert derivative with respect to u into derivative with respect to x
    const derivative = derivativeU / h;

    return {
        method: "Stirling's Interpolation",
        x,
        x0,
        h,
        u,
        derivative,
        differenceTable,
        warning: Math.abs(u) > 0.5
            ? 'Stirling is most suitable near the central point.'
            : null
    };
}

module.exports = stirling;
