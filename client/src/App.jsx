
import { useState } from 'react';
import { calculateDerivative } from './services/api';
import './index.css';

import {
    ResponsiveContainer,
    ComposedChart,
    Line,
    Scatter,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    Legend,
    ReferenceLine
} from 'recharts';


// Calculate factorial
function factorial(n) {
    let result = 1;

    for (let i = 2; i <= n; i++) {
        result *= i;
    }

    return result;
}


// Newton Forward polynomial evaluation
function evaluateForward(table, u) {
    let result = table[0][0];
    let product = 1;

    for (let k = 1; k < table.length; k++) {
        product *= (u - (k - 1));

        result += table[k][0] * product / factorial(k);
    }

    return result;
}


// Newton Backward polynomial evaluation
function evaluateBackward(table, u) {
    let result = table[0][table[0].length - 1];
    let product = 1;

    for (let k = 1; k < table.length; k++) {
        product *= (u + (k - 1));

        const lastIndex = table[k].length - 1;

        result += table[k][lastIndex] * product / factorial(k);
    }

    return result;
}


// Stirling polynomial evaluation
function evaluateStirling(table, m, u) {
    let result = table[0][m];

    for (let order = 1; order < table.length; order++) {
        let difference;
        let product;

        if (order % 2 === 1) {
            // Odd-order differences use the average of two values
            const r = (order - 1) / 2;

            const left = table[order][m - r - 1];
            const right = table[order][m - r];

            if (left === undefined || right === undefined) {
                break;
            }

            difference = (left + right) / 2;
            product = u;

            for (let j = 1; j <= r; j++) {
                product *= (u * u - j * j);
            }

        } else {
            // Even-order differences use one central value
            const r = order / 2;

            difference = table[order][m - r];

            if (difference === undefined) {
                break;
            }

            product = u * u;

            for (let j = 1; j < r; j++) {
                product *= (u * u - j * j);
            }
        }

        result += difference * product / factorial(order);
    }

    return result;
}


// Newton Divided Difference polynomial evaluation
function evaluateDividedDifference(table, xs, x) {
    let result = table[0][0];
    let product = 1;

    for (let k = 1; k < table.length; k++) {
        product *= (x - xs[k - 1]);

        result += table[k][0] * product;
    }

    return result;
}


// Select the correct interpolation method
function evaluateInterpolation(result, graphPoints, currentX) {

    if (result.method === 'Newton Forward Interpolation') {
        const u = (currentX - result.x0) / result.h;

        return evaluateForward(result.differenceTable, u);
    }

    if (result.method === 'Newton Backward Interpolation') {
        const u = (currentX - result.xn) / result.h;

        return evaluateBackward(result.differenceTable, u);
    }

    if (result.method === "Stirling's Interpolation") {
        const m = Math.floor((graphPoints.length - 1) / 2);
        const u = (currentX - result.x0) / result.h;

        return evaluateStirling(result.differenceTable, m, u);
    }

    if (result.method === 'Newton Divided Difference') {
        const xs = graphPoints.map(point => point.x);

        return evaluateDividedDifference(
            result.dividedDifferenceTable,
            xs,
            currentX
        );
    }

    throw new Error('Unknown interpolation method');
}


function App() {
    const [comparison, setComparison] = useState([]);
    const [method, setMethod] = useState('forward');

    const [xValues, setXValues] = useState('1, 2, 3, 4, 5, 6');
    const [yValues, setYValues] = useState('1, 8, 27, 64, 125, 216');

    const [x, setX] = useState('1');
    const [nodeCount, setNodeCount] = useState('3');

    const [result, setResult] = useState(null);
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);


    // Validate and prepare input values
    function getValidatedPayload() {
        const parseValues = (value, name) => {
            const parts = value.split(',').map(v => v.trim());

            if (parts.some(v => v === '')) {
                throw new Error(`${name} contains an empty value.`);
            }

            const numbers = parts.map(Number);

            if (!numbers.every(Number.isFinite)) {
                throw new Error(`${name} must contain only valid numbers.`);
            }

            return numbers;
        };

        const xs = parseValues(xValues, 'X values');
        const ys = parseValues(yValues, 'Y values');

        if (xs.length < 2) {
            throw new Error('Enter at least two data points.');
        }

        if (xs.length !== ys.length) {
            throw new Error('X and Y must have the same number of values.');
        }

        const sortedX = [...xs].sort((a, b) => a - b);

        for (let i = 1; i < sortedX.length; i++) {
            if (sortedX[i] === sortedX[i - 1]) {
                throw new Error('Duplicate X values are not allowed.');
            }
        }

        if (x.trim() === '' || !Number.isFinite(Number(x))) {
            throw new Error('Enter a valid evaluation point.');
        }

        const evaluationX = Number(x);

        if (
            evaluationX < sortedX[0] ||
            evaluationX > sortedX[sortedX.length - 1]
        ) {
            throw new Error('Evaluation point must be inside the data range.');
        }

        return {
            xValues: xs,
            yValues: ys,
            x: evaluationX
        };
    }


    // Calculate derivative
    async function handleCalculate(e) {
        e.preventDefault();

        setError('');
        setResult(null);
        setComparison([]);
        setLoading(true);

        try {
            const payload = getValidatedPayload();

            // Check equal spacing for Forward, Backward and Stirling
            if (method !== 'divided-difference') {
                const sortedX = [...payload.xValues].sort((a, b) => a - b);
                const h = sortedX[1] - sortedX[0];

                for (let i = 1; i < sortedX.length; i++) {
                    const expected = sortedX[0] + i * h;

                    if (
                        Math.abs(sortedX[i] - expected) >
                        1e-9 * Math.max(1, Math.abs(expected))
                    ) {
                        throw new Error(
                            'This method requires equally spaced X values.'
                        );
                    }
                }
            }

            // Validate node count for Divided Difference
            if (method === 'divided-difference') {
                payload.nodeCount = Number(nodeCount);

                if (
                    !Number.isInteger(payload.nodeCount) ||
                    payload.nodeCount < 2 ||
                    payload.nodeCount > payload.xValues.length
                ) {
                    throw new Error('Enter a valid number of data points.');
                }
            }

            const data = await calculateDerivative(method, payload);

            setResult(data);

        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }


    // Get graph data points
    const graphPoints = (
        result?.selectedNodes ||
        xValues.split(',').map((value, i) => ({
            x: Number(value),
            y: Number(yValues.split(',')[i])
        }))
    ).sort((a, b) => a.x - b.x);


    const xs = graphPoints.map(point => point.x);
    const ys = graphPoints.map(point => point.y);

    const evaluationX = Number(x);


    // Generate interpolation curve and tangent line
    const graphData = result
        ? Array.from({ length: 101 }, (_, i) => {
            const currentX =
                Math.min(...xs) +
                (Math.max(...xs) - Math.min(...xs)) * i / 100;

            const curveY = evaluateInterpolation(
                result,
                graphPoints,
                currentX
            );

            const evaluationY = evaluateInterpolation(
                result,
                graphPoints,
                evaluationX
            );

            const tangentY =
                evaluationY +
                result.derivative * (currentX - evaluationX);

            return {
                x: currentX,
                curve: curveY,
                tangent: tangentY
            };
        })
        : [];


    // Compare all four methods
    async function handleCompare() {
        setComparison([]);
        setError('');

        try {
            const payload = getValidatedPayload();

            const sortedX = [...payload.xValues].sort((a, b) => a - b);
            const h = sortedX[1] - sortedX[0];

            // Forward, Backward and Stirling require equal spacing
            for (let i = 1; i < sortedX.length; i++) {
                const expected = sortedX[0] + i * h;

                if (
                    Math.abs(sortedX[i] - expected) >
                    1e-9 * Math.max(1, Math.abs(expected))
                ) {
                    throw new Error(
                        'Newton Forward, Backward and Stirling require equally spaced X values.'
                    );
                }
            }

            if (
                !Number.isInteger(Number(nodeCount)) ||
                Number(nodeCount) < 2 ||
                Number(nodeCount) > payload.xValues.length
            ) {
                throw new Error(
                    'Node count must be between 2 and the number of data points.'
                );
            }

            const methods = [
                { key: 'forward', name: 'Newton Forward' },
                { key: 'backward', name: 'Newton Backward' },
                { key: 'stirling', name: 'Stirling' },
                {
                    key: 'divided-difference',
                    name: 'Newton Divided Difference'
                }
            ];

            const results = await Promise.all(
                methods.map(async method => {
                    try {
                        const data = await calculateDerivative(method.key, {
                            ...payload,
                            ...(method.key === 'divided-difference'
                                ? { nodeCount: payload.xValues.length }
                                : {})
                        });

                        return {
                            method: method.name,
                            derivative: data.derivative,
                            status: 'Success'
                        };

                    } catch (err) {
                        return {
                            method: method.name,
                            derivative: '-',
                            status: err.message
                        };
                    }
                })
            );

            setComparison(results);

        } catch (err) {
            setError(err.message);
        }
    }


    // Select the correct table
    const displayTable = result
        ? result.differenceTable || result.dividedDifferenceTable
        : null;

    const isDividedDifference = Boolean(result?.dividedDifferenceTable);


    return (
        <main className="container">

            <h1>Numerical Differentiation Calculator</h1>

            <p className="subtitle">
                Calculate first derivatives using Newton interpolation methods.
            </p>


            {/* Input form */}
            <form onSubmit={handleCalculate} className="calculator">

                <label>Numerical Method</label>

                <select
                    value={method}
                    onChange={e => {
                        setMethod(e.target.value);
                        setResult(null);
                    }}
                >
                    <option value="forward">Newton Forward</option>
                    <option value="backward">Newton Backward</option>
                    <option value="stirling">Stirling</option>
                    <option value="divided-difference">
                        Newton Divided Difference
                    </option>
                </select>


                <label>X Values (comma separated)</label>

                <input
                    value={xValues}
                    onChange={e => {
                        setXValues(e.target.value);
                        setResult(null);
                    }}
                    placeholder="1, 2, 3, 4, 5"
                    required
                />


                <label>Y Values (comma separated)</label>

                <input
                    value={yValues}
                    onChange={e => {
                        setYValues(e.target.value);
                        setResult(null);
                    }}
                    placeholder="1, 8, 27, 64, 125"
                    required
                />


                <label>Evaluation Point (x)</label>

                <input
                    type="number"
                    step="any"
                    value={x}
                    onChange={e => {
                        setX(e.target.value);
                        setResult(null);
                    }}
                    required
                />


                {method === 'divided-difference' && (
                    <>
                        <label>Number of Data Points</label>

                        <input
                            type="number"
                            min="2"
                            value={nodeCount}
                            onChange={e => {
                                setNodeCount(e.target.value);
                                setResult(null);
                            }}
                        />
                    </>
                )}


                <button type="submit" disabled={loading}>
                    {loading ? 'Calculating...' : 'Calculate Derivative'}
                </button>

            </form>


            {error && <p className="error">{error}</p>}


            {/* Calculation result */}
            {result && (
                <section className="result">

                    <h2>Calculation Result</h2>

                    <p>
                        <strong>Method:</strong> {result.method}
                    </p>

                    <p>
                        <strong>Evaluation Point:</strong> {result.x}
                    </p>


                    <h3>First Derivative</h3>

                    <p className="answer">
                        {result.derivative}
                    </p>


                    <div className="calculation-details">

                        <h3>Calculation Details</h3>

                        {result.x0 !== undefined && (
                            <p>
                                <strong>Starting point (x₀):</strong> {result.x0}
                            </p>
                        )}

                        {result.xn !== undefined && (
                            <p>
                                <strong>Last point (xₙ):</strong> {result.xn}
                            </p>
                        )}

                        {result.h !== undefined && (
                            <p>
                                <strong>Step size (h):</strong> {result.h}
                            </p>
                        )}

                        {result.u !== undefined && (
                            <p>
                                <strong>Normalized value (u):</strong> {result.u}
                            </p>
                        )}

                        {result.nodeCount !== undefined && (
                            <p>
                                <strong>Selected node count:</strong> {result.nodeCount}
                            </p>
                        )}

                        {result.warning && (
                            <p className="error">{result.warning}</p>
                        )}

                        <p>
                            <strong>Final first derivative:</strong> {result.derivative}
                        </p>

                    </div>


                    {/* Difference table */}
                    {displayTable && (
                        <>
                            <h3>
                                {isDividedDifference
                                    ? 'Divided Difference Table'
                                    : 'Difference Table'}
                            </h3>

                            <div className="table-wrapper">

                                <table>
                                    <tbody>

                                        {displayTable.map((row, i) => (
                                            <tr key={i}>

                                                <th>
                                                    {isDividedDifference
                                                        ? (i === 0 ? 'y' : `DD ${i}`)
                                                        : (i === 0 ? 'y' : `Δ${i}y`)}
                                                </th>

                                                {row.map((value, j) => (
                                                    <td key={j}>
                                                        {Number(value.toFixed(6))}
                                                    </td>
                                                ))}

                                            </tr>
                                        ))}

                                    </tbody>
                                </table>

                            </div>
                        </>
                    )}

                </section>
            )}


            {/* Compare all methods */}
            <button
                type="button"
                onClick={handleCompare}
            >
                Compare All Methods
            </button>


            {comparison.length > 0 && (
                <>
                    <h3>Method Comparison</h3>

                    <div className="table-wrapper">

                        <table>

                            <thead>
                                <tr>
                                    <th>Method</th>
                                    <th>First Derivative</th>
                                    <th>Status</th>
                                </tr>
                            </thead>

                            <tbody>

                                {comparison.map((item, i) => (
                                    <tr key={i}>
                                        <td>{item.method}</td>
                                        <td>{item.derivative}</td>
                                        <td>{item.status}</td>
                                    </tr>
                                ))}

                            </tbody>

                        </table>

                    </div>
                </>
            )}


            {/* Graph visualization */}
            {result && (
                <section className="result">

                    <h2>Graph Visualization</h2>

                    <ResponsiveContainer width="100%" height={350}>

                        <ComposedChart data={graphData}>

                            <CartesianGrid strokeDasharray="3 3" />

                            <XAxis
                                dataKey="x"
                                type="number"
                                domain={['dataMin', 'dataMax']}
                                label={{
                                    value: 'X',
                                    position: 'insideBottom',
                                    offset: -5
                                }}
                            />

                            <YAxis />

                            <Tooltip />

                            <Legend />


                            <Line
                                dataKey="curve"
                                name="Interpolation Curve"
                                stroke="#2563eb"
                                dot={false}
                            />


                            <Line
                                dataKey="tangent"
                                name="Estimated Tangent"
                                stroke="#16a34a"
                                dot={false}
                            />


                            <Scatter
                                data={xs.map((value, i) => ({
                                    x: value,
                                    y: ys[i]
                                }))}
                                dataKey="y"
                                name="Data Points"
                                fill="#dc2626"
                            />


                            <ReferenceLine
                                x={evaluationX}
                                stroke="#f59e0b"
                                strokeDasharray="5 5"
                                label="Evaluation Point"
                            />

                        </ComposedChart>

                    </ResponsiveContainer>

                </section>
            )}

        </main>
    );
}

export default App;
