// A small neural network that learns in the browser. No libraries.
// It gets a moment in time (0 to 1) and answers with a height on the graph (0 to 10).
// It only uses + - * / and square roots, so it learns exactly the same thing in every browser.
window.Brain = function Brain(layers, seed, wiggle) {
  'use strict';
  const sizes = [1, ...layers, 1]; // one number goes in, one number comes out
  const last = sizes.length - 2; // the last set of weights
  const numbers = n => new Float64Array(n);
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const bell = () => {
    let sum = -6;
    for (let i = 0; i < 12; i++) sum += random();
    return sum;
  };
  const tanh = x => {
    if (x > 4.97) return 1;
    if (x < -4.97) return -1;
    const y = x * x;
    return (x * (135135 + y * (17325 + y * (378 + y)))) / (135135 + y * (62370 + y * (3150 + y * 28)));
  };

  // ---------- the weights between each pair of layers. "wiggle" is how wild the first line may be.
  const weights = [];
  for (let k = 0; k <= last; k++) {
    const from = sizes[k], to = sizes[k + 1], count = from * to, start = k ? 1 / Math.sqrt(from) : wiggle;
    const w = numbers(count), bias = numbers(to);
    for (let i = 0; i < count; i++) w[i] = bell() * start;
    if (k < last) for (let j = 0; j < to; j++) bias[j] = bell() * (k ? 0.3 : wiggle);
    weights.push({
      from, to, w, bias,
      wSlope: numbers(count), biasSlope: numbers(to), // which way is downhill
      wMean: numbers(count), wSpread: numbers(count), biasMean: numbers(to), biasSpread: numbers(to) // what Adam remembers
    });
  }
  const says = sizes.map(numbers); // what every neuron says about the last moment
  const blame = sizes.map(numbers); // how much every neuron was to blame for the mistake
  const off = new Set(); // neurons that a visitor switched off, as "layer_number"

  // ---------- run: one moment goes in, one height comes out
  function run(x) {
    says[0][0] = x * 2 - 1;
    for (let k = 0; k <= last; k++) {
      const { from, to, w, bias } = weights[k], input = says[k], output = says[k + 1];
      for (let j = 0, i = 0; j < to; j++) {
        let sum = bias[j];
        for (let a = 0; a < from; a++) sum += w[i++] * input[a];
        output[j] = k === last ? sum : off.size && off.has(`${k + 1}_${j}`) ? 0 : tanh(sum);
      }
    }
    return says[last + 1][0] * 3 + 6;
  }

  // ---------- train: one round of learning, with backpropagation and Adam
  let fade1 = 1, fade2 = 1;
  function train(points, rate) {
    for (const layer of weights) {
      layer.wSlope.fill(0);
      layer.biasSlope.fill(0);
    }
    for (const point of points) {
      blame[last + 1][0] = (2 * (run(point.x) - point.y)) / 3 / points.length;
      for (let k = last; k >= 0; k--) {
        const { from, to, w, wSlope, biasSlope } = weights[k], input = says[k], here = blame[k + 1], before = blame[k];
        before.fill(0);
        for (let j = 0, i = 0; j < to; j++) {
          biasSlope[j] += here[j];
          for (let a = 0; a < from; a++, i++) {
            wSlope[i] += here[j] * input[a];
            before[a] += here[j] * w[i];
          }
        }
        if (k) for (let a = 0; a < from; a++) before[a] *= 1 - input[a] * input[a];
      }
    }
    fade1 *= 0.9;
    fade2 *= 0.999;
    const size = (rate * Math.sqrt(1 - fade2)) / (1 - fade1);
    for (const layer of weights) {
      improve(layer.w, layer.wSlope, layer.wMean, layer.wSpread, size);
      improve(layer.bias, layer.biasSlope, layer.biasMean, layer.biasSpread, size);
    }
  }
  function improve(value, slope, mean, spread, size) {
    for (let i = 0; i < value.length; i++) {
      mean[i] = 0.9 * mean[i] + 0.1 * slope[i];
      spread[i] = 0.999 * spread[i] + 0.001 * slope[i] * slope[i];
      value[i] -= (size * mean[i]) / (Math.sqrt(spread[i]) + 1e-8);
    }
  }

  // ---------- error: the typical distance between the line and the points
  function error(points) {
    let sum = 0;
    for (const point of points) sum += (run(point.x) - point.y) ** 2;
    return points.length ? Math.sqrt(sum / points.length) : 0;
  }

  return { sizes, weights, says, off, run, train, error };
};
