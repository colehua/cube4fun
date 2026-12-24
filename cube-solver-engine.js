
/**
 * CubeSolver Engine - High-Performance Solver for 2x2 through 6x6, Pyraminx, and Skewb
 * Fully self-contained pure JavaScript speedcubing solver.
 */
(function(global) {
  'use strict';
  var RootScope = typeof window !== 'undefined' ? window : (typeof global !== 'undefined' ? global : this);

  // --- 3x3 KOCIEMBA CORE ---
  (function() {
  // Centers
  var B, BL, BR, Cube, D, DB, DBL, DF, DFR, DL, DLF, DR, DRB, F, FL, FR, L, R, U, UB, UBR, UF, UFL, UL, ULB, UR, URF, centerColor, centerFacelet, cornerColor, cornerFacelet, edgeColor, edgeFacelet;

  [U, R, F, D, L, B] = [0, 1, 2, 3, 4, 5];

  // Corners
  [URF, UFL, ULB, UBR, DFR, DLF, DBL, DRB] = [0, 1, 2, 3, 4, 5, 6, 7];

  // Edges
  [UR, UF, UL, UB, DR, DF, DL, DB, FR, FL, BL, BR] = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];

  [centerFacelet, cornerFacelet, edgeFacelet] = (function() {
    var _B, _D, _F, _L, _R, _U;
    _U = function(x) {
      return x - 1;
    };
    _R = function(x) {
      return _U(9) + x;
    };
    _F = function(x) {
      return _R(9) + x;
    };
    _D = function(x) {
      return _F(9) + x;
    };
    _L = function(x) {
      return _D(9) + x;
    };
    _B = function(x) {
      return _L(9) + x;
    };
    return [
      // Centers
      [4,
      13,
      22,
      31,
      40,
      49],
      // Corners
      [[_U(9),
      _R(1),
      _F(3)],
      [_U(7),
      _F(1),
      _L(3)],
      [_U(1),
      _L(1),
      _B(3)],
      [_U(3),
      _B(1),
      _R(3)],
      [_D(3),
      _F(9),
      _R(7)],
      [_D(1),
      _L(9),
      _F(7)],
      [_D(7),
      _B(9),
      _L(7)],
      [_D(9),
      _R(9),
      _B(7)]],
      // Edges
      [[_U(6),
      _R(2)],
      [_U(8),
      _F(2)],
      [_U(4),
      _L(2)],
      [_U(2),
      _B(2)],
      [_D(6),
      _R(8)],
      [_D(2),
      _F(8)],
      [_D(4),
      _L(8)],
      [_D(8),
      _B(8)],
      [_F(6),
      _R(4)],
      [_F(4),
      _L(6)],
      [_B(6),
      _L(4)],
      [_B(4),
      _R(6)]]
    ];
  })();

  centerColor = ['U', 'R', 'F', 'D', 'L', 'B'];

  cornerColor = [['U', 'R', 'F'], ['U', 'F', 'L'], ['U', 'L', 'B'], ['U', 'B', 'R'], ['D', 'F', 'R'], ['D', 'L', 'F'], ['D', 'B', 'L'], ['D', 'R', 'B']];

  edgeColor = [['U', 'R'], ['U', 'F'], ['U', 'L'], ['U', 'B'], ['D', 'R'], ['D', 'F'], ['D', 'L'], ['D', 'B'], ['F', 'R'], ['F', 'L'], ['B', 'L'], ['B', 'R']];

  Cube = (function() {
    var faceNames, faceNums, parseAlg;

    class Cube {
      constructor(other) {
        var x;
        if (other != null) {
          this.init(other);
        } else {
          this.identity();
        }
        // For moves to avoid allocating new objects each time
        this.newCenter = (function() {
          var k, results;
          results = [];
          for (x = k = 0; k <= 5; x = ++k) {
            results.push(0);
          }
          return results;
        })();
        this.newCp = (function() {
          var k, results;
          results = [];
          for (x = k = 0; k <= 7; x = ++k) {
            results.push(0);
          }
          return results;
        })();
        this.newEp = (function() {
          var k, results;
          results = [];
          for (x = k = 0; k <= 11; x = ++k) {
            results.push(0);
          }
          return results;
        })();
        this.newCo = (function() {
          var k, results;
          results = [];
          for (x = k = 0; k <= 7; x = ++k) {
            results.push(0);
          }
          return results;
        })();
        this.newEo = (function() {
          var k, results;
          results = [];
          for (x = k = 0; k <= 11; x = ++k) {
            results.push(0);
          }
          return results;
        })();
      }

      init(state) {
        this.center = state.center.slice(0);
        this.co = state.co.slice(0);
        this.ep = state.ep.slice(0);
        this.cp = state.cp.slice(0);
        return this.eo = state.eo.slice(0);
      }

      identity() {
        var x;
        // Initialize to the identity cube
        this.center = [0, 1, 2, 3, 4, 5];
        this.cp = [0, 1, 2, 3, 4, 5, 6, 7];
        this.co = (function() {
          var k, results;
          results = [];
          for (x = k = 0; k <= 7; x = ++k) {
            results.push(0);
          }
          return results;
        })();
        this.ep = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
        return this.eo = (function() {
          var k, results;
          results = [];
          for (x = k = 0; k <= 11; x = ++k) {
            results.push(0);
          }
          return results;
        })();
      }

      toJSON() {
        return {
          center: this.center,
          cp: this.cp,
          co: this.co,
          ep: this.ep,
          eo: this.eo
        };
      }

      asString() {
        var corner, edge, i, k, l, m, n, o, ori, p, result;
        result = [];
        for (i = k = 0; k <= 5; i = ++k) {
          result[9 * i + 4] = centerColor[this.center[i]];
        }
        for (i = l = 0; l <= 7; i = ++l) {
          corner = this.cp[i];
          ori = this.co[i];
          for (n = m = 0; m <= 2; n = ++m) {
            result[cornerFacelet[i][(n + ori) % 3]] = cornerColor[corner][n];
          }
        }
        for (i = o = 0; o <= 11; i = ++o) {
          edge = this.ep[i];
          ori = this.eo[i];
          for (n = p = 0; p <= 1; n = ++p) {
            result[edgeFacelet[i][(n + ori) % 2]] = edgeColor[edge][n];
          }
        }
        return result.join('');
      }

      static fromString(str) {
        var col1, col2, cube, i, j, k, l, m, o, ori, p, q, r, ref;
        cube = new Cube;
        for (i = k = 0; k <= 5; i = ++k) {
          for (j = l = 0; l <= 5; j = ++l) {
            if (str[9 * i + 4] === centerColor[j]) {
              cube.center[i] = j;
            }
          }
        }
        for (i = m = 0; m <= 7; i = ++m) {
          for (ori = o = 0; o <= 2; ori = ++o) {
            if ((ref = str[cornerFacelet[i][ori]]) === 'U' || ref === 'D') {
              break;
            }
          }
          col1 = str[cornerFacelet[i][(ori + 1) % 3]];
          col2 = str[cornerFacelet[i][(ori + 2) % 3]];
          for (j = p = 0; p <= 7; j = ++p) {
            if (col1 === cornerColor[j][1] && col2 === cornerColor[j][2]) {
              cube.cp[i] = j;
              cube.co[i] = ori % 3;
            }
          }
        }
        for (i = q = 0; q <= 11; i = ++q) {
          for (j = r = 0; r <= 11; j = ++r) {
            if (str[edgeFacelet[i][0]] === edgeColor[j][0] && str[edgeFacelet[i][1]] === edgeColor[j][1]) {
              cube.ep[i] = j;
              cube.eo[i] = 0;
              break;
            }
            if (str[edgeFacelet[i][0]] === edgeColor[j][1] && str[edgeFacelet[i][1]] === edgeColor[j][0]) {
              cube.ep[i] = j;
              cube.eo[i] = 1;
              break;
            }
          }
        }
        return cube;
      }

      clone() {
        return new Cube(this.toJSON());
      }

      // A class method returning a new random cube
      static random() {
        return new Cube().randomize();
      }

      isSolved() {
        var c, cent, clone, e, k, l, m;
        clone = this.clone();
        clone.move(clone.upright());
        for (cent = k = 0; k <= 5; cent = ++k) {
          if (clone.center[cent] !== cent) {
            return false;
          }
        }
        for (c = l = 0; l <= 7; c = ++l) {
          if (clone.cp[c] !== c) {
            return false;
          }
          if (clone.co[c] !== 0) {
            return false;
          }
        }
        for (e = m = 0; m <= 11; e = ++m) {
          if (clone.ep[e] !== e) {
            return false;
          }
          if (clone.eo[e] !== 0) {
            return false;
          }
        }
        return true;
      }

      // Multiply this Cube with another Cube, restricted to centers.
      centerMultiply(other) {
        var from, k, to;
        for (to = k = 0; k <= 5; to = ++k) {
          from = other.center[to];
          this.newCenter[to] = this.center[from];
        }
        [this.center, this.newCenter] = [this.newCenter, this.center];
        return this;
      }

      // Multiply this Cube with another Cube, restricted to corners.
      cornerMultiply(other) {
        var from, k, to;
        for (to = k = 0; k <= 7; to = ++k) {
          from = other.cp[to];
          this.newCp[to] = this.cp[from];
          this.newCo[to] = (this.co[from] + other.co[to]) % 3;
        }
        [this.cp, this.newCp] = [this.newCp, this.cp];
        [this.co, this.newCo] = [this.newCo, this.co];
        return this;
      }

      // Multiply this Cube with another Cube, restricted to edges
      edgeMultiply(other) {
        var from, k, to;
        for (to = k = 0; k <= 11; to = ++k) {
          from = other.ep[to];
          this.newEp[to] = this.ep[from];
          this.newEo[to] = (this.eo[from] + other.eo[to]) % 2;
        }
        [this.ep, this.newEp] = [this.newEp, this.ep];
        [this.eo, this.newEo] = [this.newEo, this.eo];
        return this;
      }

      // Multiply this cube with another Cube
      multiply(other) {
        this.centerMultiply(other);
        this.cornerMultiply(other);
        this.edgeMultiply(other);
        return this;
      }

      move(arg) {
        var face, k, l, len, move, power, ref, ref1, x;
        ref = parseAlg(arg);
        for (k = 0, len = ref.length; k < len; k++) {
          move = ref[k];
          face = move / 3 | 0;
          power = move % 3;
          for (x = l = 0, ref1 = power; (0 <= ref1 ? l <= ref1 : l >= ref1); x = 0 <= ref1 ? ++l : --l) {
            this.multiply(Cube.moves[face]);
          }
        }
        return this;
      }

      upright() {
        var clone, i, j, k, l, result;
        clone = this.clone();
        result = [];
        for (i = k = 0; k <= 5; i = ++k) {
          if (clone.center[i] === F) {
            break;
          }
        }
        switch (i) {
          case D:
            result.push("x");
            break;
          case U:
            result.push("x'");
            break;
          case B:
            result.push("x2");
            break;
          case R:
            result.push("y");
            break;
          case L:
            result.push("y'");
        }
        if (result.length) {
          clone.move(result[0]);
        }
        for (j = l = 0; l <= 5; j = ++l) {
          if (clone.center[j] === U) {
            break;
          }
        }
        switch (j) {
          case L:
            result.push("z");
            break;
          case R:
            result.push("z'");
            break;
          case D:
            result.push("z2");
        }
        return result.join(' ');
      }

      static inverse(arg) {
        var face, k, len, move, power, result, str;
        result = (function() {
          var k, len, ref, results;
          ref = parseAlg(arg);
          results = [];
          for (k = 0, len = ref.length; k < len; k++) {
            move = ref[k];
            face = move / 3 | 0;
            power = move % 3;
            results.push(face * 3 + -(power - 1) + 1);
          }
          return results;
        })();
        result.reverse();
        if (typeof arg === 'string') {
          str = '';
          for (k = 0, len = result.length; k < len; k++) {
            move = result[k];
            face = move / 3 | 0;
            power = move % 3;
            str += faceNames[face];
            if (power === 1) {
              str += '2';
            } else if (power === 2) {
              str += "'";
            }
            str += ' ';
          }
          return str.substring(0, str.length - 1);
        } else if (arg.length != null) {
          return result;
        } else {
          return result[0];
        }
      }

    };

    Cube.prototype.randomize = (function() {
      var arePermutationsValid, generateValidRandomOrientation, generateValidRandomPermutation, getNumSwaps, isOrientationValid, randint, randomizeOrientation, result, shuffle;
      randint = function(min, max) {
        return min + Math.floor(Math.random() * (max - min + 1));
      };
      // Fisher-Yates shuffle adapted from https://stackoverflow.com/questions/2450954/how-to-randomize-shuffle-a-javascript-array
      shuffle = function(array) {
        var currentIndex, randomIndex, temporaryValue;
        currentIndex = array.length;
        // While there remain elements to shuffle...
        while (currentIndex !== 0) {
          // Pick a remaining element...
          randomIndex = randint(0, currentIndex - 1);
          currentIndex -= 1;
          // And swap it with the current element.
          temporaryValue = array[currentIndex];
          [array[currentIndex], array[randomIndex]] = [array[randomIndex], array[currentIndex]];
        }
      };
      getNumSwaps = function(arr) {
        var cur, cycleLength, i, k, numSwaps, ref, seen, x;
        numSwaps = 0;
        seen = (function() {
          var k, ref, results;
          results = [];
          for (x = k = 0, ref = arr.length - 1; (0 <= ref ? k <= ref : k >= ref); x = 0 <= ref ? ++k : --k) {
            results.push(false);
          }
          return results;
        })();
        while (true) {
          // We compute the cycle decomposition
          cur = -1;
          for (i = k = 0, ref = arr.length - 1; (0 <= ref ? k <= ref : k >= ref); i = 0 <= ref ? ++k : --k) {
            if (!seen[i]) {
              cur = i;
              break;
            }
          }
          if (cur === -1) {
            break;
          }
          cycleLength = 0;
          while (!seen[cur]) {
            seen[cur] = true;
            cycleLength++;
            cur = arr[cur];
          }
          // A cycle is equivalent to cycleLength + 1 swaps
          numSwaps += cycleLength + 1;
        }
        return numSwaps;
      };
      arePermutationsValid = function(cp, ep) {
        var numSwaps;
        numSwaps = getNumSwaps(ep) + getNumSwaps(cp);
        return numSwaps % 2 === 0;
      };
      generateValidRandomPermutation = function(cp, ep) {
        // Each shuffle only takes around 12 operations and there's a 50%
        // chance of a valid permutation so it'll finish in very good time
        shuffle(ep);
        shuffle(cp);
        while (!arePermutationsValid(cp, ep)) {
          shuffle(ep);
          shuffle(cp);
        }
      };
      randomizeOrientation = function(arr, numOrientations) {
        var i, k, ori, ref;
        ori = 0;
        for (i = k = 0, ref = arr.length - 1; (0 <= ref ? k <= ref : k >= ref); i = 0 <= ref ? ++k : --k) {
          ori += (arr[i] = randint(0, numOrientations - 1));
        }
      };
      isOrientationValid = function(arr, numOrientations) {
        return arr.reduce(function(a, b) {
          return a + b;
        }) % numOrientations === 0;
      };
      generateValidRandomOrientation = function(co, eo) {
        // There is a 1/2 and 1/3 probably respectively of each of these
        // succeeding so the probability of them running 10 times before
        // success is already only 1% and only gets exponentially lower
        // and each generation is only in the 10s of operations which is nothing
        randomizeOrientation(co, 3);
        while (!isOrientationValid(co, 3)) {
          randomizeOrientation(co, 3);
        }
        randomizeOrientation(eo, 2);
        while (!isOrientationValid(eo, 2)) {
          randomizeOrientation(eo, 2);
        }
      };
      result = function() {
        generateValidRandomPermutation(this.cp, this.ep);
        generateValidRandomOrientation(this.co, this.eo);
        return this;
      };
      return result;
    })();

    Cube.moves = [
      {
        // U
        center: [0, 1, 2, 3, 4, 5],
        cp: [UBR,
      URF,
      UFL,
      ULB,
      DFR,
      DLF,
      DBL,
      DRB],
        co: [0,
      0,
      0,
      0,
      0,
      0,
      0,
      0],
        ep: [UB,
      UR,
      UF,
      UL,
      DR,
      DF,
      DL,
      DB,
      FR,
      FL,
      BL,
      BR],
        eo: [0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0]
      },
      {
        // R
        center: [0, 1, 2, 3, 4, 5],
        cp: [DFR,
      UFL,
      ULB,
      URF,
      DRB,
      DLF,
      DBL,
      UBR],
        co: [2,
      0,
      0,
      1,
      1,
      0,
      0,
      2],
        ep: [FR,
      UF,
      UL,
      UB,
      BR,
      DF,
      DL,
      DB,
      DR,
      FL,
      BL,
      UR],
        eo: [0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0]
      },
      {
        // F
        center: [0, 1, 2, 3, 4, 5],
        cp: [UFL,
      DLF,
      ULB,
      UBR,
      URF,
      DFR,
      DBL,
      DRB],
        co: [1,
      2,
      0,
      0,
      2,
      1,
      0,
      0],
        ep: [UR,
      FL,
      UL,
      UB,
      DR,
      FR,
      DL,
      DB,
      UF,
      DF,
      BL,
      BR],
        eo: [0,
      1,
      0,
      0,
      0,
      1,
      0,
      0,
      1,
      1,
      0,
      0]
      },
      {
        // D
        center: [0, 1, 2, 3, 4, 5],
        cp: [URF,
      UFL,
      ULB,
      UBR,
      DLF,
      DBL,
      DRB,
      DFR],
        co: [0,
      0,
      0,
      0,
      0,
      0,
      0,
      0],
        ep: [UR,
      UF,
      UL,
      UB,
      DF,
      DL,
      DB,
      DR,
      FR,
      FL,
      BL,
      BR],
        eo: [0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0]
      },
      {
        // L
        center: [0, 1, 2, 3, 4, 5],
        cp: [URF,
      ULB,
      DBL,
      UBR,
      DFR,
      UFL,
      DLF,
      DRB],
        co: [0,
      1,
      2,
      0,
      0,
      2,
      1,
      0],
        ep: [UR,
      UF,
      BL,
      UB,
      DR,
      DF,
      FL,
      DB,
      FR,
      UL,
      DL,
      BR],
        eo: [0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0]
      },
      {
        // B
        center: [0, 1, 2, 3, 4, 5],
        cp: [URF,
      UFL,
      UBR,
      DRB,
      DFR,
      DLF,
      ULB,
      DBL],
        co: [0,
      0,
      1,
      2,
      0,
      0,
      2,
      1],
        ep: [UR,
      UF,
      UL,
      BR,
      DR,
      DF,
      DL,
      BL,
      FR,
      FL,
      UB,
      DB],
        eo: [0,
      0,
      0,
      1,
      0,
      0,
      0,
      1,
      0,
      0,
      1,
      1]
      },
      {
        // E
        center: [U,
      F,
      L,
      D,
      B,
      R],
        cp: [URF,
      UFL,
      ULB,
      UBR,
      DFR,
      DLF,
      DBL,
      DRB],
        co: [0,
      0,
      0,
      0,
      0,
      0,
      0,
      0],
        ep: [UR,
      UF,
      UL,
      UB,
      DR,
      DF,
      DL,
      DB,
      FL,
      BL,
      BR,
      FR],
        eo: [0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      1,
      1,
      1,
      1]
      },
      {
        // M
        center: [B,
      R,
      U,
      F,
      L,
      D],
        cp: [URF,
      UFL,
      ULB,
      UBR,
      DFR,
      DLF,
      DBL,
      DRB],
        co: [0,
      0,
      0,
      0,
      0,
      0,
      0,
      0],
        ep: [UR,
      UB,
      UL,
      DB,
      DR,
      UF,
      DL,
      DF,
      FR,
      FL,
      BL,
      BR],
        eo: [0,
      1,
      0,
      1,
      0,
      1,
      0,
      1,
      0,
      0,
      0,
      0]
      },
      {
        // S
        center: [L,
      U,
      F,
      R,
      D,
      B],
        cp: [URF,
      UFL,
      ULB,
      UBR,
      DFR,
      DLF,
      DBL,
      DRB],
        co: [0,
      0,
      0,
      0,
      0,
      0,
      0,
      0],
        ep: [UL,
      UF,
      DL,
      UB,
      UR,
      DF,
      DR,
      DB,
      FR,
      FL,
      BL,
      BR],
        eo: [1,
      0,
      1,
      0,
      1,
      0,
      1,
      0,
      0,
      0,
      0,
      0]
      }
    ];

    faceNums = {
      U: 0,
      R: 1,
      F: 2,
      D: 3,
      L: 4,
      B: 5,
      E: 6,
      M: 7,
      S: 8,
      x: 9,
      y: 10,
      z: 11,
      u: 12,
      r: 13,
      f: 14,
      d: 15,
      l: 16,
      b: 17
    };

    faceNames = {
      0: 'U',
      1: 'R',
      2: 'F',
      3: 'D',
      4: 'L',
      5: 'B',
      6: 'E',
      7: 'M',
      8: 'S',
      9: 'x',
      10: 'y',
      11: 'z',
      12: 'u',
      13: 'r',
      14: 'f',
      15: 'd',
      16: 'l',
      17: 'b'
    };

    parseAlg = function(arg) {
      var k, len, move, part, power, ref, results;
      if (typeof arg === 'string') {
        ref = arg.split(/\s+/);
        // String
        results = [];
        for (k = 0, len = ref.length; k < len; k++) {
          part = ref[k];
          if (part.length === 0) {
            // First and last can be empty
            continue;
          }
          if (part.length > 2) {
            throw new Error(`Invalid move: ${part}`);
          }
          move = faceNums[part[0]];
          if (move === void 0) {
            throw new Error(`Invalid move: ${part}`);
          }
          if (part.length === 1) {
            power = 0;
          } else {
            if (part[1] === '2') {
              power = 1;
            } else if (part[1] === "'") {
              power = 2;
            } else {
              throw new Error(`Invalid move: ${part}`);
            }
          }
          results.push(move * 3 + power);
        }
        return results;
      } else if (arg.length != null) {
        // Already an array
        return arg;
      } else {
        // A single move
        return [arg];
      }
    };

    // x
    Cube.moves.push(new Cube().move("R M' L'").toJSON());

    // y
    Cube.moves.push(new Cube().move("U E' D'").toJSON());

    // z
    Cube.moves.push(new Cube().move("F S B'").toJSON());

    // u
    Cube.moves.push(new Cube().move("U E'").toJSON());

    // r
    Cube.moves.push(new Cube().move("R M'").toJSON());

    // f
    Cube.moves.push(new Cube().move("F S").toJSON());

    // d
    Cube.moves.push(new Cube().move("D E").toJSON());

    // l
    Cube.moves.push(new Cube().move("L M").toJSON());

    // b
    Cube.moves.push(new Cube().move("B S'").toJSON());

    return Cube;

  }).call(this);

  //# Globals
  RootScope.Cube = Cube;

}).call(RootScope);

  (function() {
  var B, BL, BR, Cnk, Cube, D, DB, DBL, DF, DFR, DL, DLF, DR, DRB, F, FL, FR, Include, L, N_FLIP, N_FRtoBR, N_PARITY, N_SLICE1, N_SLICE2, N_TWIST, N_UBtoDF, N_URFtoDLF, N_URtoDF, N_URtoUL, R, U, UB, UBR, UF, UFL, UL, ULB, UR, URF, allMoves1, allMoves2, computeMoveTable, computePruningTable, faceNames, faceNums, factorial, key, max, mergeURtoDF, moveTableParams, nextMoves1, nextMoves2, permutationIndex, pruning, pruningTableParams, rotateLeft, rotateRight, value,
    indexOf = [].indexOf;

  Cube = RootScope.Cube;

  // Centers
  [U, R, F, D, L, B] = [0, 1, 2, 3, 4, 5];

  // Corners
  [URF, UFL, ULB, UBR, DFR, DLF, DBL, DRB] = [0, 1, 2, 3, 4, 5, 6, 7];

  // Edges
  [UR, UF, UL, UB, DR, DF, DL, DB, FR, FL, BL, BR] = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];

  //# Helpers

  // n choose k, i.e. the binomial coeffiecient
  Cnk = function(n, k) {
    var i, j, s;
    if (n < k) {
      return 0;
    }
    if (k > n / 2) {
      k = n - k;
    }
    s = 1;
    i = n;
    j = 1;
    while (i !== n - k) {
      s *= i;
      s /= j;
      i--;
      j++;
    }
    return s;
  };

  // n!
  factorial = function(n) {
    var f, i, m, ref;
    f = 1;
    for (i = m = 2, ref = n; (2 <= ref ? m <= ref : m >= ref); i = 2 <= ref ? ++m : --m) {
      f *= i;
    }
    return f;
  };

  // Maximum of two values
  max = function(a, b) {
    if (a > b) {
      return a;
    } else {
      return b;
    }
  };

  // Rotate elements between l and r left by one place
  rotateLeft = function(array, l, r) {
    var i, m, ref, ref1, tmp;
    tmp = array[l];
    for (i = m = ref = l, ref1 = r - 1; (ref <= ref1 ? m <= ref1 : m >= ref1); i = ref <= ref1 ? ++m : --m) {
      array[i] = array[i + 1];
    }
    return array[r] = tmp;
  };

  // Rotate elements between l and r right by one place
  rotateRight = function(array, l, r) {
    var i, m, ref, ref1, tmp;
    tmp = array[r];
    for (i = m = ref = r, ref1 = l + 1; (ref <= ref1 ? m <= ref1 : m >= ref1); i = ref <= ref1 ? ++m : --m) {
      array[i] = array[i - 1];
    }
    return array[l] = tmp;
  };

  // Generate a function that computes permutation indices.

  // The permutation index actually encodes two indices: Combination,
  // i.e. positions of the cubies start..end (A) and their respective
  // permutation (B). The maximum value for B is

  //   maxB = (end - start + 1)!

  // and the index is A * maxB + B
  permutationIndex = function(context, start, end, fromEnd = false) {
    var i, maxAll, maxB, maxOur, our, permName;
    maxOur = end - start;
    maxB = factorial(maxOur + 1);
    if (context === 'corners') {
      maxAll = 7;
      permName = 'cp';
    } else {
      maxAll = 11;
      permName = 'ep';
    }
    our = (function() {
      var m, ref, results;
      results = [];
      for (i = m = 0, ref = maxOur; (0 <= ref ? m <= ref : m >= ref); i = 0 <= ref ? ++m : --m) {
        results.push(0);
      }
      return results;
    })();
    return function(index) {
      var a, b, c, j, k, m, o, p, perm, q, ref, ref1, ref10, ref2, ref3, ref4, ref5, ref6, ref7, ref8, ref9, t, u, w, x, y, z;
      if (index != null) {
        for (i = m = 0, ref = maxOur; (0 <= ref ? m <= ref : m >= ref); i = 0 <= ref ? ++m : --m) {
          // Reset our to [start..end]
          our[i] = i + start;
        }
        b = index % maxB; // permutation
        a = index / maxB | 0; // combination
        
        // Invalidate all edges
        perm = this[permName];
        for (i = o = 0, ref1 = maxAll; (0 <= ref1 ? o <= ref1 : o >= ref1); i = 0 <= ref1 ? ++o : --o) {
          perm[i] = -1;
        }
// Generate permutation from index b
        for (j = p = 1, ref2 = maxOur; (1 <= ref2 ? p <= ref2 : p >= ref2); j = 1 <= ref2 ? ++p : --p) {
          k = b % (j + 1);
          b = b / (j + 1) | 0;
          // TODO: Implement rotateRightBy(our, 0, j, k)
          while (k > 0) {
            rotateRight(our, 0, j);
            k--;
          }
        }
        // Generate combination and set our edges
        x = maxOur;
        if (fromEnd) {
          for (j = q = 0, ref3 = maxAll; (0 <= ref3 ? q <= ref3 : q >= ref3); j = 0 <= ref3 ? ++q : --q) {
            c = Cnk(maxAll - j, x + 1);
            if (a - c >= 0) {
              perm[j] = our[maxOur - x];
              a -= c;
              x--;
            }
          }
        } else {
          for (j = t = ref4 = maxAll; (ref4 <= 0 ? t <= 0 : t >= 0); j = ref4 <= 0 ? ++t : --t) {
            c = Cnk(j, x + 1);
            if (a - c >= 0) {
              perm[j] = our[x];
              a -= c;
              x--;
            }
          }
        }
        return this;
      } else {
        perm = this[permName];
        for (i = u = 0, ref5 = maxOur; (0 <= ref5 ? u <= ref5 : u >= ref5); i = 0 <= ref5 ? ++u : --u) {
          our[i] = -1;
        }
        a = b = x = 0;
        // Compute the index a < ((maxAll + 1) choose (maxOur + 1)) and
        // the permutation
        if (fromEnd) {
          for (j = w = ref6 = maxAll; (ref6 <= 0 ? w <= 0 : w >= 0); j = ref6 <= 0 ? ++w : --w) {
            if ((start <= (ref7 = perm[j]) && ref7 <= end)) {
              a += Cnk(maxAll - j, x + 1);
              our[maxOur - x] = perm[j];
              x++;
            }
          }
        } else {
          for (j = y = 0, ref8 = maxAll; (0 <= ref8 ? y <= ref8 : y >= ref8); j = 0 <= ref8 ? ++y : --y) {
            if ((start <= (ref9 = perm[j]) && ref9 <= end)) {
              a += Cnk(j, x + 1);
              our[x] = perm[j];
              x++;
            }
          }
        }
// Compute the index b < (maxOur + 1)! for the permutation
        for (j = z = ref10 = maxOur; (ref10 <= 0 ? z <= 0 : z >= 0); j = ref10 <= 0 ? ++z : --z) {
          k = 0;
          while (our[j] !== start + j) {
            rotateLeft(our, 0, j);
            k++;
          }
          b = (j + 1) * b + k;
        }
        return a * maxB + b;
      }
    };
  };

  Include = {
    // The twist of the 8 corners, 0 <= twist < 3^7. The orientation of
    // the DRB corner is fully determined by the orientation of the other
    // corners.
    twist: function(twist) {
      var i, m, o, ori, parity, v;
      if (twist != null) {
        parity = 0;
        for (i = m = 6; m >= 0; i = --m) {
          ori = twist % 3;
          twist = (twist / 3) | 0;
          this.co[i] = ori;
          parity += ori;
        }
        this.co[7] = (3 - parity % 3) % 3;
        return this;
      } else {
        v = 0;
        for (i = o = 0; o <= 6; i = ++o) {
          v = 3 * v + this.co[i];
        }
        return v;
      }
    },
    // The flip of the 12 edges, 0 <= flip < 2^11. The orientation of the
    // BR edge is fully determined by the orientation of the other edges.
    flip: function(flip) {
      var i, m, o, ori, parity, v;
      if (flip != null) {
        parity = 0;
        for (i = m = 10; m >= 0; i = --m) {
          ori = flip % 2;
          flip = flip / 2 | 0;
          this.eo[i] = ori;
          parity += ori;
        }
        this.eo[11] = (2 - parity % 2) % 2;
        return this;
      } else {
        v = 0;
        for (i = o = 0; o <= 10; i = ++o) {
          v = 2 * v + this.eo[i];
        }
        return v;
      }
    },
    // Parity of the corner permutation
    cornerParity: function() {
      var i, j, m, o, ref, ref1, ref2, ref3, s;
      s = 0;
      for (i = m = ref = DRB, ref1 = URF + 1; (ref <= ref1 ? m <= ref1 : m >= ref1); i = ref <= ref1 ? ++m : --m) {
        for (j = o = ref2 = i - 1, ref3 = URF; (ref2 <= ref3 ? o <= ref3 : o >= ref3); j = ref2 <= ref3 ? ++o : --o) {
          if (this.cp[j] > this.cp[i]) {
            s++;
          }
        }
      }
      return s % 2;
    },
    // Parity of the edges permutation. Parity of corners and edges are
    // the same if the cube is solvable.
    edgeParity: function() {
      var i, j, m, o, ref, ref1, ref2, ref3, s;
      s = 0;
      for (i = m = ref = BR, ref1 = UR + 1; (ref <= ref1 ? m <= ref1 : m >= ref1); i = ref <= ref1 ? ++m : --m) {
        for (j = o = ref2 = i - 1, ref3 = UR; (ref2 <= ref3 ? o <= ref3 : o >= ref3); j = ref2 <= ref3 ? ++o : --o) {
          if (this.ep[j] > this.ep[i]) {
            s++;
          }
        }
      }
      return s % 2;
    },
    // Permutation of the six corners URF, UFL, ULB, UBR, DFR, DLF
    URFtoDLF: permutationIndex('corners', URF, DLF),
    // Permutation of the three edges UR, UF, UL
    URtoUL: permutationIndex('edges', UR, UL),
    // Permutation of the three edges UB, DR, DF
    UBtoDF: permutationIndex('edges', UB, DF),
    // Permutation of the six edges UR, UF, UL, UB, DR, DF
    URtoDF: permutationIndex('edges', UR, DF),
    // Permutation of the equator slice edges FR, FL, BL and BR
    FRtoBR: permutationIndex('edges', FR, BR, true)
  };

  for (key in Include) {
    value = Include[key];
    Cube.prototype[key] = value;
  }

  computeMoveTable = function(context, coord, size) {
    var apply, cube, i, inner, j, k, m, move, o, p, ref, results;
    // Loop through all valid values for the coordinate, setting cube's
    // state in each iteration. Then apply each of the 18 moves to the
    // cube, and compute the resulting coordinate.
    apply = context === 'corners' ? 'cornerMultiply' : 'edgeMultiply';
    cube = new Cube;
    results = [];
    for (i = m = 0, ref = size - 1; (0 <= ref ? m <= ref : m >= ref); i = 0 <= ref ? ++m : --m) {
      cube[coord](i);
      inner = [];
      for (j = o = 0; o <= 5; j = ++o) {
        move = Cube.moves[j];
        for (k = p = 0; p <= 2; k = ++p) {
          cube[apply](move);
          inner.push(cube[coord]());
        }
        // 4th face turn restores the cube
        cube[apply](move);
      }
      results.push(inner);
    }
    return results;
  };

  // Because we only have the phase 2 URtoDF coordinates, we need to
  // merge the URtoUL and UBtoDF coordinates to URtoDF in the beginning
  // of phase 2.
  mergeURtoDF = (function() {
    var a, b;
    a = new Cube;
    b = new Cube;
    return function(URtoUL, UBtoDF) {
      var i, m;
      // Collisions can be found because unset are set to -1
      a.URtoUL(URtoUL);
      b.UBtoDF(UBtoDF);
      for (i = m = 0; m <= 7; i = ++m) {
        if (a.ep[i] !== -1) {
          if (b.ep[i] !== -1) {
            return -1; // collision
          } else {
            b.ep[i] = a.ep[i];
          }
        }
      }
      return b.URtoDF();
    };
  })();

  N_TWIST = 2187; // 3^7 corner orientations

  N_FLIP = 2048; // 2^11 possible edge flips

  N_PARITY = 2; // 2 possible parities

  N_FRtoBR = 11880; // 12!/(12-4)! permutations of FR..BR edges

  N_SLICE1 = 495; // (12 choose 4) possible positions of FR..BR edges

  N_SLICE2 = 24; // 4! permutations of FR..BR edges in phase 2

  N_URFtoDLF = 20160; // 8!/(8-6)! permutations of URF..DLF corners

  
  // The URtoDF move table is only computed for phase 2 because the full
  // table would have >650000 entries
  N_URtoDF = 20160; // 8!/(8-6)! permutation of UR..DF edges in phase 2

  N_URtoUL = 1320; // 12!/(12-3)! permutations of UR..UL edges

  N_UBtoDF = 1320; // 12!/(12-3)! permutations of UB..DF edges

  
  // The move table for parity is so small that it's included here
  Cube.moveTables = {
    parity: [[1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1], [0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0]],
    twist: null,
    flip: null,
    FRtoBR: null,
    URFtoDLF: null,
    URtoDF: null,
    URtoUL: null,
    UBtoDF: null,
    mergeURtoDF: null
  };

  // Other move tables are computed on the fly
  moveTableParams = {
    // name: [scope, size]
    twist: ['corners', N_TWIST],
    flip: ['edges', N_FLIP],
    FRtoBR: ['edges', N_FRtoBR],
    URFtoDLF: ['corners', N_URFtoDLF],
    URtoDF: ['edges', N_URtoDF],
    URtoUL: ['edges', N_URtoUL],
    UBtoDF: ['edges', N_UBtoDF],
    mergeURtoDF: []
  };

  Cube.computeMoveTables = function(...tables) {
    var len, m, name, scope, size, tableName;
    if (tables.length === 0) {
      tables = (function() {
        var results;
        results = [];
        for (name in moveTableParams) {
          results.push(name);
        }
        return results;
      })();
    }
    for (m = 0, len = tables.length; m < len; m++) {
      tableName = tables[m];
      if (this.moveTables[tableName] !== null) {
        // Already computed
        continue;
      }
      if (tableName === 'mergeURtoDF') {
        this.moveTables.mergeURtoDF = (function() {
          var UBtoDF, URtoUL, o, results;
          results = [];
          for (URtoUL = o = 0; o <= 335; URtoUL = ++o) {
            results.push((function() {
              var p, results1;
              results1 = [];
              for (UBtoDF = p = 0; p <= 335; UBtoDF = ++p) {
                results1.push(mergeURtoDF(URtoUL, UBtoDF));
              }
              return results1;
            })());
          }
          return results;
        })();
      } else {
        [scope, size] = moveTableParams[tableName];
        this.moveTables[tableName] = computeMoveTable(scope, tableName, size);
      }
    }
    return this;
  };

  // Phase 1: All moves are valid
  allMoves1 = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17];

  // The list of next valid phase 1 moves when the given face was turned
  // in the last move
  nextMoves1 = (function() {
    var face, lastFace, m, next, o, p, power, results;
    results = [];
    for (lastFace = m = 0; m <= 5; lastFace = ++m) {
      next = [];
// Don't allow commuting moves, e.g. U U'. Also make sure that
// opposite faces are always moved in the same order, i.e. allow
// U D but no D U. This avoids sequences like U D U'.
      for (face = o = 0; o <= 5; face = ++o) {
        if (face !== lastFace && face !== lastFace - 3) {
// single, double or inverse move
          for (power = p = 0; p <= 2; power = ++p) {
            next.push(face * 3 + power);
          }
        }
      }
      results.push(next);
    }
    return results;
  })();

  // Phase 2: Double moves of all faces plus quarter moves of U and D
  allMoves2 = [0, 1, 2, 4, 7, 9, 10, 11, 13, 16];

  nextMoves2 = (function() {
    var face, lastFace, len, m, next, o, p, power, powers, results;
    results = [];
    for (lastFace = m = 0; m <= 5; lastFace = ++m) {
      next = [];
      for (face = o = 0; o <= 5; face = ++o) {
        if (!(face !== lastFace && face !== lastFace - 3)) {
          continue;
        }
        // Allow all moves of U and D and double moves of others
        powers = face === 0 || face === 3 ? [0, 1, 2] : [1];
        for (p = 0, len = powers.length; p < len; p++) {
          power = powers[p];
          next.push(face * 3 + power);
        }
      }
      results.push(next);
    }
    return results;
  })();

  // 8 values are encoded in one number
  pruning = function(table, index, value) {
    var pos, shift, slot;
    pos = index % 8;
    slot = index >> 3;
    shift = pos << 2;
    if (value != null) {
      // Set
      table[slot] &= ~(0xF << shift);
      table[slot] |= value << shift;
      return value;
    } else {
      // Get
      return (table[slot] & (0xF << shift)) >>> shift;
    }
  };

  computePruningTable = function(phase, size, currentCoords, nextIndex) {
    var current, depth, done, index, len, m, move, moves, next, o, ref, table, x;
    // Initialize all values to 0xF
    table = (function() {
      var m, ref, results;
      results = [];
      for (x = m = 0, ref = Math.ceil(size / 8) - 1; (0 <= ref ? m <= ref : m >= ref); x = 0 <= ref ? ++m : --m) {
        results.push(0xFFFFFFFF);
      }
      return results;
    })();
    if (phase === 1) {
      moves = allMoves1;
    } else {
      moves = allMoves2;
    }
    depth = 0;
    pruning(table, 0, depth);
    done = 1;
    // In each iteration, take each state found in the previous depth and
    // compute the next state. Stop when all states have been assigned a
    // depth.
    while (done !== size) {
      for (index = m = 0, ref = size - 1; (0 <= ref ? m <= ref : m >= ref); index = 0 <= ref ? ++m : --m) {
        if (!(pruning(table, index) === depth)) {
          continue;
        }
        current = currentCoords(index);
        for (o = 0, len = moves.length; o < len; o++) {
          move = moves[o];
          next = nextIndex(current, move);
          if (pruning(table, next) === 0xF) {
            pruning(table, next, depth + 1);
            done++;
          }
        }
      }
      depth++;
    }
    return table;
  };

  Cube.pruningTables = {
    sliceTwist: null,
    sliceFlip: null,
    sliceURFtoDLFParity: null,
    sliceURtoDFParity: null
  };

  pruningTableParams = {
    // name: [phase, size, currentCoords, nextIndex]
    sliceTwist: [
      1,
      N_SLICE1 * N_TWIST,
      function(index) {
        return [index % N_SLICE1,
      index / N_SLICE1 | 0];
      },
      function(current,
      move) {
        var newSlice,
      newTwist,
      slice,
      twist;
        [slice,
      twist] = current;
        newSlice = Cube.moveTables.FRtoBR[slice * 24][move] / 24 | 0;
        newTwist = Cube.moveTables.twist[twist][move];
        return newTwist * N_SLICE1 + newSlice;
      }
    ],
    sliceFlip: [
      1,
      N_SLICE1 * N_FLIP,
      function(index) {
        return [index % N_SLICE1,
      index / N_SLICE1 | 0];
      },
      function(current,
      move) {
        var flip,
      newFlip,
      newSlice,
      slice;
        [slice,
      flip] = current;
        newSlice = Cube.moveTables.FRtoBR[slice * 24][move] / 24 | 0;
        newFlip = Cube.moveTables.flip[flip][move];
        return newFlip * N_SLICE1 + newSlice;
      }
    ],
    sliceURFtoDLFParity: [
      2,
      N_SLICE2 * N_URFtoDLF * N_PARITY,
      function(index) {
        return [index % 2,
      (index / 2 | 0) % N_SLICE2,
      (index / 2 | 0) / N_SLICE2 | 0];
      },
      function(current,
      move) {
        var URFtoDLF,
      newParity,
      newSlice,
      newURFtoDLF,
      parity,
      slice;
        [parity,
      slice,
      URFtoDLF] = current;
        newParity = Cube.moveTables.parity[parity][move];
        newSlice = Cube.moveTables.FRtoBR[slice][move];
        newURFtoDLF = Cube.moveTables.URFtoDLF[URFtoDLF][move];
        return (newURFtoDLF * N_SLICE2 + newSlice) * 2 + newParity;
      }
    ],
    sliceURtoDFParity: [
      2,
      N_SLICE2 * N_URtoDF * N_PARITY,
      function(index) {
        return [index % 2,
      (index / 2 | 0) % N_SLICE2,
      (index / 2 | 0) / N_SLICE2 | 0];
      },
      function(current,
      move) {
        var URtoDF,
      newParity,
      newSlice,
      newURtoDF,
      parity,
      slice;
        [parity,
      slice,
      URtoDF] = current;
        newParity = Cube.moveTables.parity[parity][move];
        newSlice = Cube.moveTables.FRtoBR[slice][move];
        newURtoDF = Cube.moveTables.URtoDF[URtoDF][move];
        return (newURtoDF * N_SLICE2 + newSlice) * 2 + newParity;
      }
    ]
  };

  Cube.computePruningTables = function(...tables) {
    var len, m, name, params, tableName;
    if (tables.length === 0) {
      tables = (function() {
        var results;
        results = [];
        for (name in pruningTableParams) {
          results.push(name);
        }
        return results;
      })();
    }
    for (m = 0, len = tables.length; m < len; m++) {
      tableName = tables[m];
      if (this.pruningTables[tableName] !== null) {
        // Already computed
        continue;
      }
      params = pruningTableParams[tableName];
      this.pruningTables[tableName] = computePruningTable(...params);
    }
    return this;
  };

  Cube.initSolver = function() {
    Cube.computeMoveTables();
    return Cube.computePruningTables();
  };

  Cube.prototype.solveUpright = function(maxDepth = 22) {
    var State, freeStates, moveNames, phase1, phase1search, phase2, phase2search, solution, state, x;
    // Names for all moves, i.e. U, U2, U', F, F2, ...
    moveNames = (function() {
      var face, faceName, m, o, power, powerName, result;
      faceName = ['U', 'R', 'F', 'D', 'L', 'B'];
      powerName = ['', '2', "'"];
      result = [];
      for (face = m = 0; m <= 5; face = ++m) {
        for (power = o = 0; o <= 2; power = ++o) {
          result.push(faceName[face] + powerName[power]);
        }
      }
      return result;
    })();
    State = class State {
      constructor(cube) {
        this.parent = null;
        this.lastMove = null;
        this.depth = 0;
        if (cube) {
          this.init(cube);
        }
      }

      init(cube) {
        // Phase 1 coordinates
        this.flip = cube.flip();
        this.twist = cube.twist();
        this.slice = cube.FRtoBR() / N_SLICE2 | 0;
        // Phase 2 coordinates
        this.parity = cube.cornerParity();
        this.URFtoDLF = cube.URFtoDLF();
        this.FRtoBR = cube.FRtoBR();
        // These are later merged to URtoDF when phase 2 begins
        this.URtoUL = cube.URtoUL();
        this.UBtoDF = cube.UBtoDF();
        return this;
      }

      solution() {
        if (this.parent) {
          return this.parent.solution() + moveNames[this.lastMove] + ' ';
        } else {
          return '';
        }
      }

      //# Helpers
      move(table, index, move) {
        return Cube.moveTables[table][index][move];
      }

      pruning(table, index) {
        return pruning(Cube.pruningTables[table], index);
      }

      //# Phase 1

      // Return the next valid phase 1 moves for this state
      moves1() {
        if (this.lastMove !== null) {
          return nextMoves1[this.lastMove / 3 | 0];
        } else {
          return allMoves1;
        }
      }

      // Compute the minimum number of moves to the end of phase 1
      minDist1() {
        var d1, d2;
        // The maximum number of moves to the end of phase 1 wrt. the
        // combination flip and slice coordinates only
        d1 = this.pruning('sliceFlip', N_SLICE1 * this.flip + this.slice);
        // The combination of twist and slice coordinates
        d2 = this.pruning('sliceTwist', N_SLICE1 * this.twist + this.slice);
        // The true minimal distance is the maximum of these two
        return max(d1, d2);
      }

      // Compute the next phase 1 state for the given move
      next1(move) {
        var next;
        next = freeStates.pop();
        next.parent = this;
        next.lastMove = move;
        next.depth = this.depth + 1;
        next.flip = this.move('flip', this.flip, move);
        next.twist = this.move('twist', this.twist, move);
        next.slice = this.move('FRtoBR', this.slice * 24, move) / 24 | 0;
        return next;
      }

      //# Phase 2

      // Return the next valid phase 2 moves for this state
      moves2() {
        if (this.lastMove !== null) {
          return nextMoves2[this.lastMove / 3 | 0];
        } else {
          return allMoves2;
        }
      }

      // Compute the minimum number of moves to the solved cube
      minDist2() {
        var d1, d2, index1, index2;
        index1 = (N_SLICE2 * this.URtoDF + this.FRtoBR) * N_PARITY + this.parity;
        d1 = this.pruning('sliceURtoDFParity', index1);
        index2 = (N_SLICE2 * this.URFtoDLF + this.FRtoBR) * N_PARITY + this.parity;
        d2 = this.pruning('sliceURFtoDLFParity', index2);
        return max(d1, d2);
      }

      // Initialize phase 2 coordinates
      init2(top = true) {
        if (this.parent !== null) {
          this.parent.init2(false);
          this.URFtoDLF = this.move('URFtoDLF', this.parent.URFtoDLF, this.lastMove);
          this.FRtoBR = this.move('FRtoBR', this.parent.FRtoBR, this.lastMove);
          this.parity = this.move('parity', this.parent.parity, this.lastMove);
          this.URtoUL = this.move('URtoUL', this.parent.URtoUL, this.lastMove);
          this.UBtoDF = this.move('UBtoDF', this.parent.UBtoDF, this.lastMove);
        }
        if (top) {
          return this.URtoDF = this.move('mergeURtoDF', this.URtoUL, this.UBtoDF);
        }
      }

      // Compute the next phase 2 state for the given move
      next2(move) {
        var next;
        next = freeStates.pop();
        next.parent = this;
        next.lastMove = move;
        next.depth = this.depth + 1;
        next.URFtoDLF = this.move('URFtoDLF', this.URFtoDLF, move);
        next.FRtoBR = this.move('FRtoBR', this.FRtoBR, move);
        next.parity = this.move('parity', this.parity, move);
        next.URtoDF = this.move('URtoDF', this.URtoDF, move);
        return next;
      }

    };
    solution = null;
    phase1search = function(state) {
      if (state.minDist1() === 0) {
        phase1(state, 0);
        if (solution !== null) return;
      }
      for (let depth = 1; depth <= maxDepth; depth++) {
        phase1(state, depth);
        if (solution !== null) break;
      }
    };
    phase1 = function(state, depth) {
      var len, m, move, next, ref, ref1, results;
      if (depth === 0) {
        if (state.minDist1() === 0) {
          // Make sure we don't start phase 2 with a phase 2 move as the
          // last move in phase 1, because phase 2 would then repeat the
          // same move.
          if (state.lastMove === null || (ref = state.lastMove, indexOf.call(allMoves2, ref) < 0)) {
            return phase2search(state);
          }
        }
      } else if (depth > 0) {
        if (state.minDist1() <= depth) {
          ref1 = state.moves1();
          results = [];
          for (m = 0, len = ref1.length; m < len; m++) {
            move = ref1[m];
            next = state.next1(move);
            phase1(next, depth - 1);
            freeStates.push(next);
            if (solution !== null) {
              break;
            } else {
              results.push(void 0);
            }
          }
          return results;
        }
      }
    };
    phase2search = function(state) {
      state.init2();
      if (state.minDist2() === 0) {
        solution = state.solution();
        return;
      }
      for (let depth = 1; depth <= maxDepth - state.depth; depth++) {
        phase2(state, depth);
        if (solution !== null) break;
      }
    };
    phase2 = function(state, depth) {
      var len, m, move, next, ref, results;
      if (depth === 0) {
        if (state.minDist2() === 0) {
          return solution = state.solution();
        }
      } else if (depth > 0) {
        if (state.minDist2() <= depth) {
          ref = state.moves2();
          results = [];
          for (m = 0, len = ref.length; m < len; m++) {
            move = ref[m];
            next = state.next2(move);
            phase2(next, depth - 1);
            freeStates.push(next);
            if (solution !== null) {
              break;
            } else {
              results.push(void 0);
            }
          }
          return results;
        }
      }
    };
    freeStates = (function() {
      var m, ref, results;
      results = [];
      for (x = m = 0, ref = maxDepth + 1; (0 <= ref ? m <= ref : m >= ref); x = 0 <= ref ? ++m : --m) {
        results.push(new State);
      }
      return results;
    })();
    state = freeStates.pop().init(this);
    phase1search(state);
    freeStates.push(state);
    // Trim the trailing space
    if (solution.length > 0) {
      solution = solution.substring(0, solution.length - 1);
    }
    return solution;
  };

  faceNums = {
    U: 0,
    R: 1,
    F: 2,
    D: 3,
    L: 4,
    B: 5
  };

  faceNames = {
    0: 'U',
    1: 'R',
    2: 'F',
    3: 'D',
    4: 'L',
    5: 'B'
  };

  Cube.prototype.solve = function(maxDepth = 22) {
    var clone, len, m, move, ref, rotation, solution, upright, uprightSolution;
    clone = this.clone();
    upright = clone.upright();
    clone.move(upright);
    rotation = new Cube().move(upright).center;
    uprightSolution = clone.solveUpright(maxDepth);
    solution = [];
    ref = uprightSolution.split(' ');
    for (m = 0, len = ref.length; m < len; m++) {
      move = ref[m];
      solution.push(faceNames[rotation[faceNums[move[0]]]]);
      if (move.length > 1) {
        solution[solution.length - 1] += move[1];
      }
    }
    return solution.join(' ');
  };

  Cube.scramble = function() {
    return Cube.inverse(Cube.random().solve());
  };

}).call(RootScope);

  var CubeClass = (RootScope && RootScope.Cube) ? RootScope.Cube : Cube;

  // --- MOVE OPTIMIZER ---
  function optimizeMoves(moveString) {
    if (!moveString || !moveString.trim()) return "";
    let moves = moveString.trim().split(/\s+/);
    let changed = true;

    const faceOpposite = {
        'U': 'D', 'D': 'U',
        'L': 'R', 'R': 'L',
        'F': 'B', 'B': 'F'
    };

    function parseMove(m) {
        let base = m.replace(/['2]$/, '');
        let count = 1;
        if (m.endsWith("'")) count = 3;
        else if (m.endsWith("2")) count = 2;
        return { base, count };
    }

    function formatMove(base, count) {
        count = (count % 4 + 4) % 4;
        if (count === 0) return null;
        if (count === 1) return base;
        if (count === 2) return base + '2';
        if (count === 3) return base + "'";
    }

    let iterations = 0;
    while (changed && iterations < 50) {
        iterations++;
        changed = false;
        let newMoves = [];
        let i = 0;
        while (i < moves.length) {
            let m1 = parseMove(moves[i]);
            if (i + 1 < moves.length) {
                let m2 = parseMove(moves[i + 1]);
                if (m1.base === m2.base) {
                    let combined = formatMove(m1.base, m1.count + m2.count);
                    if (combined) newMoves.push(combined);
                    i += 2;
                    changed = true;
                    continue;
                }
                if (i + 2 < moves.length) {
                    let m3 = parseMove(moves[i + 2]);
                    if (m1.base === m3.base && faceOpposite[m1.base] === m2.base) {
                        let combined = formatMove(m1.base, m1.count + m3.count);
                        newMoves.push(moves[i + 1]);
                        if (combined) newMoves.push(combined);
                        i += 3;
                        changed = true;
                        continue;
                    }
                }
            }
            newMoves.push(moves[i]);
            i++;
        }
        moves = newMoves;
    }
    return moves.join(' ');
  }

  function optimizeOrder3Moves(movesStr) {
    if (!movesStr) return "";
    let moves = movesStr.trim().split(/\s+/).filter(Boolean);
    let changed = true;
    while (changed) {
      changed = false;
      const newMoves = [];
      let i = 0;
      while (i < moves.length) {
        if (i + 1 < moves.length) {
          const m1 = moves[i];
          const m2 = moves[i + 1];
          const b1 = m1.replace("'", "");
          const b2 = m2.replace("'", "");
          if (b1 === b2) {
            const p1 = m1.endsWith("'") ? 2 : 1;
            const p2 = m2.endsWith("'") ? 2 : 1;
            const total = (p1 + p2) % 3;
            if (total === 1) newMoves.push(b1);
            else if (total === 2) newMoves.push(b1 + "'");
            i += 2;
            changed = true;
            continue;
          }
        }
        newMoves.push(moves[i]);
        i++;
      }
      moves = newMoves;
    }
    return moves.join(' ');
  }

  // turns of one fifth: U = 1, U2 = 2, U2' = 3 (two back), U' = 4 (one back)
  const megaCount = (m) => { const two = m.includes('2'), back = m.includes("'"); return two ? (back ? 3 : 2) : (back ? 4 : 1); };

  function optimizeMegaminxMoves(movesStr) {
    if (!movesStr) return "";
    let moves = movesStr.trim().split(/\s+/).filter(Boolean);
    let changed = true;
    while (changed) {
      changed = false;
      const newMoves = [];
      let i = 0;
      while (i < moves.length) {
        if (i + 1 < moves.length) {
          const m1 = moves[i];
          const m2 = moves[i + 1];
          const b1 = m1.replace(/['2]/g, "");
          const b2 = m2.replace(/['2]/g, "");
          if (b1 === b2) {
            const p1 = megaCount(m1);
            const p2 = megaCount(m2);
            const total = (p1 + p2) % 5;
            if (total === 1) newMoves.push(b1);
            else if (total === 2) newMoves.push(b1 + "2");
            else if (total === 3) newMoves.push(b1 + "2'");
            else if (total === 4) newMoves.push(b1 + "'");
            i += 2;
            changed = true;
            continue;
          }
        }
        newMoves.push(moves[i]);
        i++;
      }
      moves = newMoves;
    }
    return moves.join(' ');
  }

  // --- MOVE EXPLANATIONS ---
  const SIDE_NAMES = { U: 'top', D: 'bottom', F: 'front', B: 'back', L: 'left', R: 'right' };
  const LAYER_NAMES = { U: 'Top layer', D: 'Bottom layer', F: 'Front face', B: 'Back face', L: 'Left face', R: 'Right face' };
  const MEGA_NAMES = { U: 'Top (White)', F: 'Front (Red)', FR: 'Front-Right (Yellow)', BR: 'Back-Right (Dark Blue)', BL: 'Back-Left (Dark Green)', FL: 'Front-Left (Purple)', DR: 'Down-Right (Pink)', DBR: 'Down-Back-Right (Cyan)', DL: 'Down-Back (Lime)', DBL: 'Down-Back-Left (Orange)', DF: 'Down-Front (Cream)', D: 'Bottom (Silver)' };
  const SKEWB_NAMES = { R: 'the corner at the top, front and right', U: 'the corner at the top, back and left', L: 'the corner at the bottom, front and left', B: 'the corner at the bottom, back and right' };
  const PYRA_NAMES = { u: 'top', l: 'front left', r: 'front right', b: 'back' };
  function explainMove(m, size) {
    const back = m.endsWith("'"), way = back ? 'Counter-Clockwise' : 'Clockwise';
    if (size === 'megaminx') { const f = m.replace(/['2]/g, ''); return `${MEGA_NAMES[f] || f} ${m.includes('2') ? '144° (two clicks)' : '72° (one click)'} ${way}`; }
    if (size === 'skewb') return `Turn the half around ${SKEWB_NAMES[m[0]]} 120° ${way}`;
    if (size === 'pyraminx') { const k = m[0].toLowerCase(); return m[0] === k ? `Only the small ${PYRA_NAMES[k]} tip 120° ${way}` : `The two layers at the ${PYRA_NAMES[k]} corner 120° ${way}`; }
    const name = /^(\d*)([UDFBLR])(w?)(['2]?)$/.exec(m); if (!name) return 'Turn layer ' + m;
    const turn = name[4] === '2' ? '180° Half-Turn' : `90° ${way}`, side = SIDE_NAMES[name[2]], n = name[1] ? +name[1] : 2;
    if (name[3]) return `The ${n} outer layers at the ${side} together ${turn}`;
    if (name[1]) return `Only layer number ${n} from the ${side} ${turn}` + (name[4] === '2' ? '' : ` (as you see it from the ${side})`);
    return `${LAYER_NAMES[name[2]]} ${turn}`;
  }

  // --- 2x2x2 OPTIMAL BFS SOLVER ---
  const SOLVED_2X2 = [
    0, 0, 0, 0, // U: 0..3
    1, 1, 1, 1, // R: 4..7
    2, 2, 2, 2, // F: 8..11
    3, 3, 3, 3, // D: 12..15
    4, 4, 4, 4, // L: 16..19
    5, 5, 5, 5  // B: 20..23
  ];

  function create2x2Move(face) {
    const p = [...Array(24).keys()];
    const fBase = { U: 0, R: 4, F: 8, D: 12, L: 16, B: 20 }[face];
    p[fBase + 0] = fBase + 2;
    p[fBase + 1] = fBase + 0;
    p[fBase + 2] = fBase + 3;
    p[fBase + 3] = fBase + 1;

    if (face === 'U') {
        const f = [8, 9], r = [4, 5], b = [20, 21], l = [16, 17];
        p[f[0]] = r[0]; p[f[1]] = r[1];
        p[r[0]] = b[0]; p[r[1]] = b[1];
        p[b[0]] = l[0]; p[b[1]] = l[1];
        p[l[0]] = f[0]; p[l[1]] = f[1];
    } else if (face === 'D') {
        const f = [10, 11], r = [6, 7], b = [22, 23], l = [18, 19];
        p[f[0]] = l[0]; p[f[1]] = l[1];
        p[l[0]] = b[0]; p[l[1]] = b[1];
        p[b[0]] = r[0]; p[b[1]] = r[1];
        p[r[0]] = f[0]; p[r[1]] = f[1];
    } else if (face === 'R') {
        const u = [1, 3], f = [9, 11], d = [13, 15], b = [22, 20];
        p[u[0]] = f[0]; p[u[1]] = f[1];
        p[f[0]] = d[0]; p[f[1]] = d[1];
        p[d[0]] = b[0]; p[d[1]] = b[1];
        p[b[0]] = u[0]; p[b[1]] = u[1];
    } else if (face === 'F') {
        const u = [2, 3], r = [4, 6], d = [13, 12], l = [19, 17];
        p[u[0]] = l[0]; p[u[1]] = l[1];
        p[l[0]] = d[0]; p[l[1]] = d[1];
        p[d[0]] = r[0]; p[d[1]] = r[1];
        p[r[0]] = u[0]; p[r[1]] = u[1];
    }
    return p;
  }

  function apply2x2Perm(state, perm) {
    const next = new Array(24);
    for (let i = 0; i < 24; i++) {
        next[i] = state[perm[i]];
    }
    return next;
  }

  const moves2x2 = {};
  ['U', 'R', 'F', 'D'].forEach(f => {
    const m1 = create2x2Move(f);
    const m2 = apply2x2Perm(m1, m1);
    const m3 = apply2x2Perm(m2, m1);
    moves2x2[f] = m1;
    moves2x2[f + '2'] = m2;
    moves2x2[f + "'"] = m3;
  });

  const moveNames2x2 = ['U', "U'", 'U2', 'R', "R'", 'R2', 'F', "F'", 'F2'];
  const inverseMove2x2 = {
    'U': "U'", "U'": 'U', 'U2': 'U2',
    'R': "R'", "R'": 'R', 'R2': 'R2',
    'F': "F'", "F'": 'F', 'F2': 'F2'
  };

  function solve2x2Raw(scrambledState) {
    let isSolved = true;
    for (let i = 0; i < 24; i++) {
        if (scrambledState[i] !== SOLVED_2X2[i]) { isSolved = false; break; }
    }
    if (isSolved) return "";

    const startKey = scrambledState.join('');
    const targetKey = SOLVED_2X2.join('');

    const forwardVisited = new Map();
    const backwardVisited = new Map();

    forwardVisited.set(startKey, { move: null, parent: null });
    backwardVisited.set(targetKey, { move: null, parent: null });

    let forwardQueue = [{ state: scrambledState, key: startKey, lastMove: null }];
    let backwardQueue = [{ state: SOLVED_2X2, key: targetKey, lastMove: null }];

    let depth = 0;
    while (forwardQueue.length > 0 && backwardQueue.length > 0 && depth < 12) {
        depth++;
        const nextForward = [];
        for (const item of forwardQueue) {
            const lastFace = item.lastMove ? item.lastMove[0] : null;
            for (const m of moveNames2x2) {
                if (m[0] === lastFace) continue;
                const nextState = apply2x2Perm(item.state, moves2x2[m]);
                const nKey = nextState.join('');

                if (backwardVisited.has(nKey)) {
                    let pathF = [m];
                    let curr = item;
                    while (curr && curr.move) {
                        pathF.unshift(curr.move);
                        curr = curr.parent;
                    }
                    let pathB = [];
                    let bCurr = backwardVisited.get(nKey);
                    while (bCurr && bCurr.move) {
                        pathB.push(inverseMove2x2[bCurr.move]);
                        bCurr = bCurr.parent;
                    }
                    return optimizeMoves([...pathF, ...pathB].join(' '));
                }

                if (!forwardVisited.has(nKey)) {
                    const node = { state: nextState, key: nKey, lastMove: m, move: m, parent: item };
                    forwardVisited.set(nKey, node);
                    nextForward.push(node);
                }
            }
        }
        forwardQueue = nextForward;

        const nextBackward = [];
        for (const item of backwardQueue) {
            const lastFace = item.lastMove ? item.lastMove[0] : null;
            for (const m of moveNames2x2) {
                if (m[0] === lastFace) continue;
                const nextState = apply2x2Perm(item.state, moves2x2[m]);
                const nKey = nextState.join('');

                if (forwardVisited.has(nKey)) {
                    let pathF = [];
                    let fCurr = forwardVisited.get(nKey);
                    while (fCurr && fCurr.move) {
                        pathF.unshift(fCurr.move);
                        fCurr = fCurr.parent;
                    }
                    let pathB = [inverseMove2x2[m]];
                    let bCurr = item;
                    while (bCurr && bCurr.move) {
                        pathB.push(inverseMove2x2[bCurr.move]);
                        bCurr = bCurr.parent;
                    }
                    return optimizeMoves([...pathF, ...pathB].join(' '));
                }

                if (!backwardVisited.has(nKey)) {
                    const node = { state: nextState, key: nKey, lastMove: m, move: m, parent: item };
                    backwardVisited.set(nKey, node);
                    nextBackward.push(node);
                }
            }
        }
        backwardQueue = nextBackward;
    }
    return null;
  }

  // --- SIMULATE MOVE (For Step-by-Step Interactive Player) ---
  function rotateFaceCW(arr, N) {
    const copy = [...arr];
    for (let r = 0; r < N; r++) {
        for (let c = 0; c < N; c++) {
            arr[c * N + (N - 1 - r)] = copy[r * N + c];
        }
    }
  }

  function simulateLayerTurn(faces, N, faceName, k, isCW, count = 1) {
    const times = (count % 4 + 4) % 4;
    if (times === 0) return;

    for (let t = 0; t < times; t++) {
        if (k === 0 && isCW) {
            rotateFaceCW(faces[faceName], N);
        } else if (k === 0 && !isCW) {
            rotateFaceCW(faces[faceName], N);
            rotateFaceCW(faces[faceName], N);
            rotateFaceCW(faces[faceName], N);
        } else if (k === N - 1 && isCW) {
            const oppMap = { U: 'D', D: 'U', F: 'B', B: 'F', L: 'R', R: 'L' };
            const opp = oppMap[faceName];
            rotateFaceCW(faces[opp], N);
            rotateFaceCW(faces[opp], N);
            rotateFaceCW(faces[opp], N);
        } else if (k === N - 1 && !isCW) {
            const oppMap = { U: 'D', D: 'U', F: 'B', B: 'F', L: 'R', R: 'L' };
            const opp = oppMap[faceName];
            rotateFaceCW(faces[opp], N);
        }

        if (isCW) {
            if (faceName === 'U') {
                let r = k;
                for (let c = 0; c < N; c++) {
                    let temp = faces.F[r * N + c];
                    faces.F[r * N + c] = faces.R[r * N + c];
                    faces.R[r * N + c] = faces.B[r * N + c];
                    faces.B[r * N + c] = faces.L[r * N + c];
                    faces.L[r * N + c] = temp;
                }
            } else if (faceName === 'D') {
                let r = N - 1 - k;
                for (let c = 0; c < N; c++) {
                    let temp = faces.R[r * N + c];
                    faces.R[r * N + c] = faces.F[r * N + c];
                    faces.F[r * N + c] = faces.L[r * N + c];
                    faces.L[r * N + c] = faces.B[r * N + c];
                    faces.B[r * N + c] = temp;
                }
            } else if (faceName === 'F') {
                for (let i = 0; i < N; i++) {
                    let uIdx = (N - 1 - k) * N + i;
                    let rIdx = i * N + k;
                    let dIdx = k * N + (N - 1 - i);
                    let lIdx = (N - 1 - i) * N + (N - 1 - k);
                    let temp = faces.U[uIdx];
                    faces.U[uIdx] = faces.L[lIdx];
                    faces.L[lIdx] = faces.D[dIdx];
                    faces.D[dIdx] = faces.R[rIdx];
                    faces.R[rIdx] = temp;
                }
            } else if (faceName === 'B') {
                for (let i = 0; i < N; i++) {
                    let uIdx = k * N + i;
                    let rIdx = i * N + (N - 1 - k);
                    let dIdx = (N - 1 - k) * N + (N - 1 - i);
                    let lIdx = (N - 1 - i) * N + k;
                    let temp = faces.U[uIdx];
                    faces.U[uIdx] = faces.R[rIdx];
                    faces.R[rIdx] = faces.D[dIdx];
                    faces.D[dIdx] = faces.L[lIdx];
                    faces.L[lIdx] = temp;
                }
            } else if (faceName === 'L') {
                for (let i = 0; i < N; i++) {
                    let uIdx = i * N + k;
                    let fIdx = i * N + k;
                    let dIdx = i * N + k;
                    let bIdx = (N - 1 - i) * N + (N - 1 - k);
                    let temp = faces.U[uIdx];
                    faces.U[uIdx] = faces.B[bIdx];
                    faces.B[bIdx] = faces.D[dIdx];
                    faces.D[dIdx] = faces.F[fIdx];
                    faces.F[fIdx] = temp;
                }
            } else if (faceName === 'R') {
                for (let i = 0; i < N; i++) {
                    let uIdx = i * N + (N - 1 - k);
                    let bIdx = (N - 1 - i) * N + k;
                    let dIdx = i * N + (N - 1 - k);
                    let fIdx = i * N + (N - 1 - k);
                    let temp = faces.U[uIdx];
                    faces.U[uIdx] = faces.F[fIdx];
                    faces.F[fIdx] = faces.D[dIdx];
                    faces.D[dIdx] = faces.B[bIdx];
                    faces.B[bIdx] = temp;
                }
            }
        } else {
            simulateLayerTurn(faces, N, faceName, k, true, 3);
            return;
        }
    }
  }

  // --- PYRAMINX CYCLE HELPERS ---
  function checkPyraminxSolved(p) {
    for (const f of ['U', 'L', 'R', 'B']) {
      if (!p[f]) return false;
      const c0 = p[f][0];
      if (c0 === 'grey' || !c0) return false;
      for (let i = 1; i < 9; i++) {
        if (p[f][i] !== c0) return false;
      }
    }
    return true;
  }

  // --- SKEWB HELPERS ---
  function checkSkewbSolved(s) {
    for (const f of ['U', 'D', 'F', 'B', 'L', 'R']) {
      if (!s[f]) return false;
      const c0 = s[f][0];
      if (c0 === 'grey' || !c0) return false;
      for (let i = 1; i < 5; i++) {
        if (s[f][i] !== c0) return false;
      }
    }
    return true;
  }

  function applyMoveToFaces(faces, size, move) {
    if (size === 'pyraminx') {
      applyCornerTurn('pyraminx', faces, move);
      return;
    }
    if (size === 'skewb') {
      applyCornerTurn('skewb', faces, move);
      return;
    }
    if (size === 'megaminx') {
      applyMegaminxMove(faces, move);
      return;
    }

    const N = size, name = /^(\d*)([UDFBLR])(w?)(['2]?)$/.exec(move);
    if (!name) return;
    // "2R" = only the second layer, "3Rw" = the outer three layers, "Rw" = the outer two; a 2 at the end is a half turn
    const depth = name[1] ? +name[1] : (name[3] ? 2 : 1), count = name[4] === '2' ? 2 : (name[4] ? 3 : 1);
    for (let k = name[3] ? 0 : depth - 1; k < depth; k++) simulateLayerTurn(faces, N, name[2], k, true, count);
  }

  function cloneFaces(faces) {
    const res = {};
    for (const k in faces) res[k] = [...faces[k]];
    return res;
  }

  function checkFacesSolved(size, faces) {
    if (size === 'pyraminx') {
      if (!checkPyraminxSolved(faces)) return false;
      const cSet = new Set(['U', 'L', 'R', 'B'].map(f => faces[f][0]));
      return cSet.size === 4 && !cSet.has('grey');
    }
    if (size === 'skewb') {
      if (!checkSkewbSolved(faces)) return false;
      const cSet = new Set(['U', 'D', 'F', 'B', 'L', 'R'].map(f => faces[f][0]));
      return cSet.size === 6 && !cSet.has('grey');
    }
    if (size === 'megaminx') {
      return checkMegaminxSolved(faces);
    }
    const N = size;
    const cSet = new Set();
    for (const f of ['U', 'D', 'F', 'B', 'L', 'R']) {
      if (!faces[f]) return false;
      const c = faces[f][0];
      if (c === 'grey' || !c) return false;
      cSet.add(c);
      for (let i = 1; i < N * N; i++) {
        if (faces[f][i] !== c) return false;
      }
    }
    if (cSet.size !== 6) return false;
    return true;
  }

  // --- SOLVE DISPATCHERS ---

  const UNSOLVABLE_ERROR = "ERROR this is a unsolvible case you might want to check if you filled it in correct or not";

  const MOVES_3X3 = [
    'U', "U'", 'U2',
    'D', "D'", 'D2',
    'F', "F'", 'F2',
    'B', "B'", 'B2',
    'L', "L'", 'L2',
    'R', "R'", 'R2'
  ];

  function invertMove3x3(m) {
    if (m.endsWith('2')) return m;
    if (m.endsWith("'")) return m.slice(0, -1);
    return m + "'";
  }

  function serializeFaces3x3(faces) {
    return ['U', 'D', 'F', 'B', 'L', 'R'].map(f => faces[f].map(c => c[0] + c.length).join('')).join('');
  }

  function solveOptimalShort(faces, maxDepth = 6) {
    if (checkFacesSolved(3, faces)) {
      return { moves: "" };
    }

    const targetSolved = {
      U: new Array(9).fill(faces.U[4]),
      D: new Array(9).fill(faces.D[4]),
      F: new Array(9).fill(faces.F[4]),
      B: new Array(9).fill(faces.B[4]),
      L: new Array(9).fill(faces.L[4]),
      R: new Array(9).fill(faces.R[4])
    };

    const startKey = serializeFaces3x3(faces);
    const targetKey = serializeFaces3x3(targetSolved);
    if (startKey === targetKey) {
      return { moves: "" };
    }

    const forwardMap = new Map();
    forwardMap.set(startKey, []);
    let forwardQueue = [{ state: faces, path: [] }];

    const backwardMap = new Map();
    backwardMap.set(targetKey, []);
    let backwardQueue = [{ state: targetSolved, path: [] }];

    const halfDepth = Math.ceil(maxDepth / 2);
    const startTime = Date.now();

    for (let depth = 0; depth < halfDepth; depth++) {
      if (depth >= 2 && Date.now() - startTime > 35) {
        break; // Fast fallback to Kociemba on deeper scrambles to prevent browser freeze
      }
      const nextFwd = [];
      for (const node of forwardQueue) {
        const lastFace = node.path.length > 0 ? node.path[node.path.length - 1][0] : null;
        for (const m of MOVES_3X3) {
          if (m[0] === lastFace) continue;
          const nextState = cloneFaces(node.state);
          applyMoveToFaces(nextState, 3, m);
          const key = serializeFaces3x3(nextState);
          if (!forwardMap.has(key)) {
            const newPath = [...node.path, m];
            forwardMap.set(key, newPath);
            if (backwardMap.has(key)) {
              return { moves: [...newPath, ...backwardMap.get(key)].join(' ') };
            }
            nextFwd.push({ state: nextState, path: newPath });
          }
        }
      }
      forwardQueue = nextFwd;

      const nextBwd = [];
      for (const node of backwardQueue) {
        const firstFace = node.path.length > 0 ? node.path[0][0] : null;
        for (const m of MOVES_3X3) {
          if (m[0] === firstFace) continue;
          const inv = invertMove3x3(m);
          const prevState = cloneFaces(node.state);
          applyMoveToFaces(prevState, 3, inv);
          const key = serializeFaces3x3(prevState);
          if (!backwardMap.has(key)) {
            const newPath = [m, ...node.path];
            backwardMap.set(key, newPath);
            if (forwardMap.has(key)) {
              return { moves: [...forwardMap.get(key), ...newPath].join(' ') };
            }
            nextBwd.push({ state: prevState, path: newPath });
          }
        }
      }
      backwardQueue = nextBwd;
    }

    return null;
  }

  function solve3x3FromFaces(faces) {
    const centers = {
      U: faces.U[4],
      R: faces.R[4],
      F: faces.F[4],
      D: faces.D[4],
      L: faces.L[4],
      B: faces.B[4]
    };

    const centerSet = new Set(Object.values(centers));
    if (centerSet.size !== 6 || centerSet.has('grey')) {
      return { error: UNSOLVABLE_ERROR };
    }

    const wrong = check3x3(faces);
    if (wrong) return { error: UNSOLVABLE_ERROR, reason: wrong.reason, spots: wrong.spots };

    // Check optimal shortest solver first
    const optSol = solveOptimalShort(faces, 6);
    if (optSol && optSol.moves !== undefined) {
      return optSol;
    }

    if (CubeClass.initSolver) {
      CubeClass.initSolver();
    }

    const colorToLetter = {};
    for (const letter in centers) {
      colorToLetter[centers[letter]] = letter;
    }

    let str = "";
    for (const f of ['U', 'R', 'F', 'D', 'L', 'B']) {
      for (let i = 0; i < 9; i++) {
        const col = faces[f][i];
        if (col === 'grey') {
          return { error: UNSOLVABLE_ERROR };
        }
        const letter = colorToLetter[col];
        if (!letter) {
          return { error: UNSOLVABLE_ERROR };
        }
        str += letter;
      }
    }

    try {
      const c = CubeClass.fromString(str);
      // Invariant checks on the parsed 3x3 cube
      for (let i = 0; i < 8; i++) {
        if (c.cp[i] === undefined || c.co[i] === undefined) return { error: UNSOLVABLE_ERROR };
      }
      for (let i = 0; i < 12; i++) {
        if (c.ep[i] === undefined || c.eo[i] === undefined) return { error: UNSOLVABLE_ERROR };
      }
      const coSum = c.co.reduce((a, b) => a + b, 0);
      if (coSum % 3 !== 0) return { error: UNSOLVABLE_ERROR };
      const eoSum = c.eo.reduce((a, b) => a + b, 0);
      if (eoSum % 2 !== 0) return { error: UNSOLVABLE_ERROR };

      const rawSol = c.solve();
      if (!rawSol || typeof rawSol !== 'string') {
        return { error: UNSOLVABLE_ERROR };
      }
      return { moves: rawSol };
    } catch (e) {
      return { error: UNSOLVABLE_ERROR };
    }
  }

  function validate2x2Faces(faces) {
    const corners = [
      [faces.U[2], faces.F[0], faces.L[1]], // UFL
      [faces.U[3], faces.F[1], faces.R[0]], // UFR
      [faces.U[0], faces.B[1], faces.L[0]], // UBL
      [faces.U[1], faces.B[0], faces.R[1]], // UBR
      [faces.D[0], faces.F[2], faces.L[3]], // DFL
      [faces.D[1], faces.F[3], faces.R[2]], // DFR
      [faces.D[2], faces.B[3], faces.L[2]], // DBL
      [faces.D[3], faces.B[2], faces.R[3]]  // DBR
    ];

    const validSets = [
      'green,orange,white',
      'green,red,white',
      'blue,orange,white',
      'blue,red,white',
      'green,orange,yellow',
      'green,red,yellow',
      'blue,orange,yellow',
      'blue,red,yellow'
    ];

    const seen = new Set();
    for (let i = 0; i < 8; i++) {
      const c = corners[i];
      if (c.some(col => col === 'grey' || !col)) return false;
      const sorted = c.toSorted().join(',');
      if (!validSets.includes(sorted)) return false;
      if (seen.has(sorted)) return false;
      seen.add(sorted);
    }

    return true;
  }

  const ROT_SEQUENCES_2X2 = [
    [],
    ['y'], ['y', 'y'], ['y', 'y', 'y'],
    ['x'], ['x', 'y'], ['x', 'y', 'y'], ['x', 'y', 'y', 'y'],
    ['x', 'x'], ['x', 'x', 'y'], ['x', 'x', 'y', 'y'], ['x', 'x', 'y', 'y', 'y'],
    ['x', 'x', 'x'], ['x', 'x', 'x', 'y'], ['x', 'x', 'x', 'y', 'y'], ['x', 'x', 'x', 'y', 'y', 'y'],
    ['z'], ['z', 'y'], ['z', 'y', 'y'], ['z', 'y', 'y', 'y'],
    ['z', 'z', 'z'], ['z', 'z', 'z', 'y'], ['z', 'z', 'z', 'y', 'y'], ['z', 'z', 'z', 'y', 'y', 'y']
  ];

  function rot2x2X(f) {
    applyMoveToFaces(f, 2, 'R');
    applyMoveToFaces(f, 2, "L'");
  }
  function rot2x2Y(f) {
    applyMoveToFaces(f, 2, 'U');
    applyMoveToFaces(f, 2, "D'");
  }
  function rot2x2Z(f) {
    applyMoveToFaces(f, 2, 'F');
    applyMoveToFaces(f, 2, "B'");
  }

  function solve2x2FromFaces(faces) {
    for (const f of ['U', 'R', 'F', 'D', 'L', 'B']) {
      for (let i = 0; i < 4; i++) {
        if (faces[f][i] === 'grey') return { error: UNSOLVABLE_ERROR };
      }
    }

    if (checkFacesSolved(2, faces)) {
      return { moves: "" };
    }

    if (!validate2x2Faces(faces)) {
      return { error: UNSOLVABLE_ERROR };
    }

    const defaultMap = {
      'white': 0, 'red': 1, 'green': 2, 'yellow': 3, 'orange': 4, 'blue': 5
    };

    // Try all 24 3D cube orientations to find one where the reference DBL corner aligns
    for (const seq of ROT_SEQUENCES_2X2) {
      const cand = cloneFaces(faces);
      const labelFaces = {
        U: Array(4).fill('U'),
        D: Array(4).fill('D'),
        F: Array(4).fill('F'),
        B: Array(4).fill('B'),
        L: Array(4).fill('L'),
        R: Array(4).fill('R')
      };
      for (const step of seq) {
        if (step === 'x') { rot2x2X(cand); rot2x2X(labelFaces); }
        else if (step === 'y') { rot2x2Y(cand); rot2x2Y(labelFaces); }
        else if (step === 'z') { rot2x2Z(cand); rot2x2Z(labelFaces); }
      }

      if (cand.D[2] === 'yellow' && cand.B[3] === 'blue' && cand.L[2] === 'orange') {
        const faceMap = {
          'U': labelFaces.U[0],
          'R': labelFaces.R[0],
          'F': labelFaces.F[0]
        };

        let arr = [];
        let valid = true;
        for (const f of ['U', 'R', 'F', 'D', 'L', 'B']) {
          for (let i = 0; i < 4; i++) {
            const val = defaultMap[cand[f][i]];
            if (val === undefined) { valid = false; break; }
            arr.push(val);
          }
          if (!valid) break;
        }
        if (!valid) continue;

        const rawSol = solve2x2Raw(arr);
        if (rawSol !== null) {
          if (!rawSol) return { moves: "" };
          const mappedMoves = rawSol.split(' ').map(m => {
            const base = m.replace(/['2]/g, '');
            const suffix = m.slice(base.length);
            const origFace = faceMap[base] || base;
            return origFace + suffix;
          }).join(' ');

          const opt = optimizeMoves(mappedMoves);
          // Simulation verification on original faces:
          const v = cloneFaces(faces);
          if (opt) {
            opt.split(' ').forEach(m => applyMoveToFaces(v, 2, m));
          }
          if (checkFacesSolved(2, v)) {
            return { moves: opt };
          }
        }
      }
    }

    return { error: UNSOLVABLE_ERROR };
  }

  const MEGAMINX_FACES = ['U', 'F', 'FR', 'BR', 'BL', 'FL', 'D', 'DF', 'DR', 'DBR', 'DBL', 'DL'];

  function checkMegaminxSolved(s) {
    for (const f of MEGAMINX_FACES) {
      if (!s[f] || s[f].length !== 11) return false;
      const c0 = s[f][0];
      if (c0 === 'grey' || !c0) return false;
      for (let i = 1; i < 11; i++) {
        if (s[f][i] !== c0) return false;
      }
    }
    const cSet = new Set(MEGAMINX_FACES.map(f => s[f][0]));
    return cSet.size === 12 && !cSet.has('grey');
  }

  const MEGAMINX_PERMS = {
    U: [["U",1,"U",2],["U",2,"U",3],["U",3,"U",4],["U",4,"U",5],["U",5,"U",1],["U",6,"U",7],["U",7,"U",8],["U",8,"U",9],["U",9,"U",10],["U",10,"U",6],["F",3,"FR",3],["F",8,"FR",8],["F",9,"FR",9],["FR",3,"BR",3],["FR",8,"BR",8],["FR",9,"BR",9],["BR",3,"BL",3],["BR",8,"BL",8],["BR",9,"BL",9],["BL",3,"FL",3],["BL",8,"FL",8],["BL",9,"FL",9],["FL",3,"F",3],["FL",8,"F",8],["FL",9,"F",9]],
    F: [["U",3,"FL",2],["U",8,"FL",7],["U",9,"FL",8],["F",1,"F",2],["F",2,"F",3],["F",3,"F",4],["F",4,"F",5],["F",5,"F",1],["F",6,"F",7],["F",7,"F",8],["F",8,"F",9],["F",9,"F",10],["F",10,"F",6],["FR",4,"U",3],["FR",9,"U",8],["FR",10,"U",9],["FL",2,"DF",5],["FL",7,"DF",10],["FL",8,"DF",6],["DR",1,"FR",4],["DR",6,"FR",9],["DR",7,"FR",10],["DF",5,"DR",1],["DF",6,"DR",7],["DF",10,"DR",6]],
    FR: [["U",4,"F",2],["U",9,"F",7],["U",10,"F",8],["F",2,"DR",5],["F",7,"DR",10],["F",8,"DR",6],["FR",1,"FR",2],["FR",2,"FR",3],["FR",3,"FR",4],["FR",4,"FR",5],["FR",5,"FR",1],["FR",6,"FR",7],["FR",7,"FR",8],["FR",8,"FR",9],["FR",9,"FR",10],["FR",10,"FR",6],["BR",4,"U",4],["BR",9,"U",9],["BR",10,"U",10],["DR",5,"DBR",1],["DR",6,"DBR",7],["DR",10,"DBR",6],["DBR",1,"BR",4],["DBR",6,"BR",9],["DBR",7,"BR",10]],
    BR: [["U",5,"FR",2],["U",6,"FR",8],["U",10,"FR",7],["FR",2,"DBR",5],["FR",7,"DBR",10],["FR",8,"DBR",6],["BR",1,"BR",2],["BR",2,"BR",3],["BR",3,"BR",4],["BR",4,"BR",5],["BR",5,"BR",1],["BR",6,"BR",7],["BR",7,"BR",8],["BR",8,"BR",9],["BR",9,"BR",10],["BR",10,"BR",6],["BL",4,"U",5],["BL",9,"U",10],["BL",10,"U",6],["DBR",5,"DL",1],["DBR",6,"DL",7],["DBR",10,"DL",6],["DL",1,"BL",4],["DL",6,"BL",9],["DL",7,"BL",10]],
    BL: [["U",1,"BR",2],["U",6,"BR",7],["U",7,"BR",8],["BR",2,"DL",5],["BR",7,"DL",10],["BR",8,"DL",6],["BL",1,"BL",2],["BL",2,"BL",3],["BL",3,"BL",4],["BL",4,"BL",5],["BL",5,"BL",1],["BL",6,"BL",7],["BL",7,"BL",8],["BL",8,"BL",9],["BL",9,"BL",10],["BL",10,"BL",6],["FL",4,"U",1],["FL",9,"U",6],["FL",10,"U",7],["DL",5,"DBL",1],["DL",6,"DBL",7],["DL",10,"DBL",6],["DBL",1,"FL",4],["DBL",6,"FL",9],["DBL",7,"FL",10]],
    FL: [["U",2,"BL",2],["U",7,"BL",7],["U",8,"BL",8],["F",4,"U",2],["F",9,"U",7],["F",10,"U",8],["BL",2,"DBL",5],["BL",7,"DBL",10],["BL",8,"DBL",6],["FL",1,"FL",2],["FL",2,"FL",3],["FL",3,"FL",4],["FL",4,"FL",5],["FL",5,"FL",1],["FL",6,"FL",7],["FL",7,"FL",8],["FL",8,"FL",9],["FL",9,"FL",10],["FL",10,"FL",6],["DBL",5,"DF",1],["DBL",6,"DF",7],["DBL",10,"DF",6],["DF",1,"F",4],["DF",6,"F",9],["DF",7,"F",10]],
    DR: [["F",1,"DF",4],["F",6,"DF",9],["F",7,"DF",10],["FR",5,"F",1],["FR",6,"F",7],["FR",10,"F",6],["DR",1,"DR",2],["DR",2,"DR",3],["DR",3,"DR",4],["DR",4,"DR",5],["DR",5,"DR",1],["DR",6,"DR",7],["DR",7,"DR",8],["DR",8,"DR",9],["DR",9,"DR",10],["DR",10,"DR",6],["DBR",2,"FR",5],["DBR",7,"FR",10],["DBR",8,"FR",6],["DF",4,"D",5],["DF",9,"D",10],["DF",10,"D",6],["D",5,"DBR",2],["D",6,"DBR",8],["D",10,"DBR",7]],
    DBR: [["FR",1,"DR",4],["FR",6,"DR",9],["FR",7,"DR",10],["BR",5,"FR",1],["BR",6,"FR",7],["BR",10,"FR",6],["DR",4,"D",4],["DR",9,"D",9],["DR",10,"D",10],["DBR",1,"DBR",2],["DBR",2,"DBR",3],["DBR",3,"DBR",4],["DBR",4,"DBR",5],["DBR",5,"DBR",1],["DBR",6,"DBR",7],["DBR",7,"DBR",8],["DBR",8,"DBR",9],["DBR",9,"DBR",10],["DBR",10,"DBR",6],["DL",2,"BR",5],["DL",7,"BR",10],["DL",8,"BR",6],["D",4,"DL",2],["D",9,"DL",7],["D",10,"DL",8]],
    DL: [["BR",1,"DBR",4],["BR",6,"DBR",9],["BR",7,"DBR",10],["BL",5,"BR",1],["BL",6,"BR",7],["BL",10,"BR",6],["DBR",4,"D",3],["DBR",9,"D",8],["DBR",10,"D",9],["DL",1,"DL",2],["DL",2,"DL",3],["DL",3,"DL",4],["DL",4,"DL",5],["DL",5,"DL",1],["DL",6,"DL",7],["DL",7,"DL",8],["DL",8,"DL",9],["DL",9,"DL",10],["DL",10,"DL",6],["DBL",2,"BL",5],["DBL",7,"BL",10],["DBL",8,"BL",6],["D",3,"DBL",2],["D",8,"DBL",7],["D",9,"DBL",8]],
    DBL: [["BL",1,"DL",4],["BL",6,"DL",9],["BL",7,"DL",10],["FL",5,"BL",1],["FL",6,"BL",7],["FL",10,"BL",6],["DL",4,"D",2],["DL",9,"D",7],["DL",10,"D",8],["DBL",1,"DBL",2],["DBL",2,"DBL",3],["DBL",3,"DBL",4],["DBL",4,"DBL",5],["DBL",5,"DBL",1],["DBL",6,"DBL",7],["DBL",7,"DBL",8],["DBL",8,"DBL",9],["DBL",9,"DBL",10],["DBL",10,"DBL",6],["DF",2,"FL",5],["DF",7,"FL",10],["DF",8,"FL",6],["D",2,"DF",2],["D",7,"DF",7],["D",8,"DF",8]],
    DF: [["F",5,"FL",1],["F",6,"FL",7],["F",10,"FL",6],["FL",1,"DBL",4],["FL",6,"DBL",9],["FL",7,"DBL",10],["DR",2,"F",5],["DR",7,"F",10],["DR",8,"F",6],["DBL",4,"D",1],["DBL",9,"D",6],["DBL",10,"D",7],["DF",1,"DF",2],["DF",2,"DF",3],["DF",3,"DF",4],["DF",4,"DF",5],["DF",5,"DF",1],["DF",6,"DF",7],["DF",7,"DF",8],["DF",8,"DF",9],["DF",9,"DF",10],["DF",10,"DF",6],["D",1,"DR",2],["D",6,"DR",7],["D",7,"DR",8]],
    D: [["DR",3,"DF",3],["DR",8,"DF",8],["DR",9,"DF",9],["DBR",3,"DR",3],["DBR",8,"DR",8],["DBR",9,"DR",9],["DL",3,"DBR",3],["DL",8,"DBR",8],["DL",9,"DBR",9],["DBL",3,"DL",3],["DBL",8,"DL",8],["DBL",9,"DL",9],["DF",3,"DBL",3],["DF",8,"DBL",8],["DF",9,"DBL",9],["D",1,"D",2],["D",2,"D",3],["D",3,"D",4],["D",4,"D",5],["D",5,"D",1],["D",6,"D",7],["D",7,"D",8],["D",8,"D",9],["D",9,"D",10],["D",10,"D",6]],
  };

  function applyMegaminxMove(faces, move) {
    if (!faces || !move) return;
    const base = move.replace(/['2]/g, '');
    const perm = MEGAMINX_PERMS[base];
    if (!perm) return;
    const count = megaCount(move);
    for (let c = 0; c < count; c++) {
      const backup = {};
      for (let i = 0; i < perm.length; i++) {
        const p = perm[i];
        if (!backup[p[0]]) backup[p[0]] = {};
        backup[p[0]][p[1]] = faces[p[0]][p[1]];
      }
      for (let i = 0; i < perm.length; i++) {
        const p = perm[i];
        faces[p[2]][p[3]] = backup[p[0]][p[1]];
      }
    }
  }

  // =========================================================================
  // --- REAL PUZZLES: turns and solvers that work on the puzzle in your hand ---
  // =========================================================================
  // Skewb: each turn moves the half around one corner, a third of a circle. R = top front right, U = top back left, L = bottom front left, B = bottom back right.
  // Pyraminx: U, L, R, B turn the two layers at a corner, u, l, r, b only its tip. (Worked out from the 3D places of the stickers.)
  const CORNER_TURNS = {"skewb":{"R":["F0 U0 R0","F1 U2 R3","F2 U4 R1","F4 U3 R2","B1 D2 L2"],"U":["F1 D3 R2","B0 U0 L0","B1 U3 L3","B2 U1 L1","B4 U2 L2"],"L":["F0 D0 L0","F1 D2 L3","F3 D1 L4","F4 D3 L2","B4 U3 R3"],"B":["F4 U2 L3","B0 D0 R0","B1 D3 R3","B3 D4 R4","B4 D2 R2"]},"pyraminx":{"U":["U0 L0 R0","U1 L1 R1","U2 L2 R2","U3 L3 R3"],"u":["U0 L0 R0"],"L":["U1 B6 L6","U4 B8 L8","U5 B7 L7","U6 B3 L3"],"l":["U4 B8 L8"],"R":["U3 R6 B6","U6 R1 B1","U7 R5 B5","U8 R4 B4"],"r":["U8 R4 B4"],"B":["L1 B3 R6","L4 B0 R8","L5 B2 R7","L6 B1 R3"],"b":["L4 B0 R8"]}};
  const CORNER_LISTS = {}; for (const kind in CORNER_TURNS) { CORNER_LISTS[kind] = {}; for (const m in CORNER_TURNS[kind]) CORNER_LISTS[kind][m] = CORNER_TURNS[kind][m].map((r) => r.split(' ').map((q) => [q[0], +q[1]])); }
  function applyCornerTurn(kind, faces, m) {
    const list = CORNER_LISTS[kind][m[0]]; if (!list) return;
    for (let t = m.endsWith("'") ? 2 : 1; t > 0; t--) for (const [a, b, c] of list) { const last = faces[c[0]][c[1]]; faces[c[0]][c[1]] = faces[b[0]][b[1]]; faces[b[0]][b[1]] = faces[a[0]][a[1]]; faces[a[0]][a[1]] = last; }
  }

  const STANDARD_OPPOSITE = { white: 'yellow', yellow: 'white', green: 'blue', blue: 'green', red: 'orange', orange: 'red' };
  const CUBE_FACES = ['U', 'R', 'F', 'D', 'L', 'B'];

  // A picture of the puzzle as pieces. A "frame" is one way to put a piece into a place (a corner has 3 frames in each place).
  const modelCache = new Map();
  function modelOf(size) {
    if (modelCache.has(size)) return modelCache.get(size);
    const mega = size === 'megaminx', sides = mega ? MEGAMINX_FACES : CUBE_FACES, per = mega ? 11 : size * size, total = sides.length * per, sideAt = {}; sides.forEach((f, i) => { sideAt[f] = i; });
    const outer = mega ? sides.flatMap((f) => [f, f + "'"]) : sides.flatMap((f) => [f, f + "'", f + '2']), deep = mega ? 0 : Math.floor(size / 2) - 1, inner = [];
    for (let k = 1; k <= deep; k++) inner.push(CUBE_FACES.flatMap((f) => ['', "'", '2'].map((s) => (k + 1) + f + s)));
    const middle = !mega && size > 3 && size % 2 ? ['U', 'F', 'R'].flatMap((f) => ['', "'", '2'].map((s) => (size + 1) / 2 + f + s)) : [];
    const go = {}; // go[move][sticker] = the place where this sticker goes
    for (const m of [...outer, ...inner.flat(), ...middle]) {
      const f = {}; sides.forEach((s, i) => { f[s] = Array.from({ length: per }, (_, q) => i * per + q); }); applyMoveToFaces(f, size, m);
      const g = new Int16Array(total); sides.forEach((s, i) => f[s].forEach((from, q) => { g[from] = i * per + q; })); go[m] = g;
    }
    const undo = (m) => (m.endsWith('2') ? m : m.endsWith("'") ? m.slice(0, -1) : m + "'");
    // stickers that always move together are one piece
    const all = [...outer, ...inner.flat()], groups = new Map(), quarter = all.filter((m) => !/['2]$/.test(m));
    const mark = Array.from({ length: total }, (_, s) => quarter.filter((m) => go[m][s] !== s || (mega ? false : Math.floor(s / per) === sideAt[m.replace(/^\d/, '')] && m.length === 1 && s % per === (per - 1) / 2)).join());
    for (let s = 0; s < total; s++) { if (!mark[s]) continue; if (!groups.has(mark[s])) groups.set(mark[s], []); groups.get(mark[s]).push(s); }
    const orbits = [], home = new Int16Array(total).fill(-1);
    for (const first of [...groups.values()].sort((a, b) => b.length - a.length)) {
      if (home[first[0]] >= 0 || (first.length === 1 && first[0] % per === (mega ? 0 : (per - 1) / 2))) continue;
      const frames = [first.slice()], index = new Map([[first.join(), 0]]);
      for (let i = 0; i < frames.length; i++) for (const m of all) { const t = frames[i].map((s) => go[m][s]), key = t.join(); if (!index.has(key)) { index.set(key, frames.length); frames.push(t); } }
      const pieces = new Set(frames.map((t) => t.slice().sort((a, b) => a - b).join())).size, o = { frames, index, stickers: first.length, pieces, turns: frames.length / pieces, place: frames.map((t) => Math.min(...t)) };
      for (const t of frames) for (const s of t) home[s] = orbits.length; orbits.push(o);
    }
    const model = { size, mega, sides, per, total, sideAt, outer, inner, middle, go, undo, orbits, all, library: new Map() };
    modelCache.set(size, model); return model;
  }

  const sequence = (model, moves) => { let p = null; for (const m of moves) { const g = model.go[m]; p = p ? p.map((x) => g[x]) : Int16Array.from(g); } return p; };
  // the places that a move row changes in one orbit: [from frame, to frame]
  const effect = (o, p) => { const out = []; o.frames.forEach((t, i) => { const to = o.index.get(t.map((s) => p[s]).join()); if (to !== i) out.push(to === undefined ? null : [i, to]); }); return out; };

  // All ways to swap three pieces in a ring and leave the others alone: [A, B] = A B A' B', with one or two turns before and their undo after
  function libraryFor(model, number) {
    if (model.library.has(number)) return model.library.get(number);
    const o = model.orbits[number], { undo, outer, inner, middle, mega } = model, tuples = [], want = 3 * o.turns, kind = mega ? (o.stickers === 2 ? 'free' : 'corner') : o.stickers === 2 ? 'wing' : 'centre';
    if (kind === 'free') for (const a of outer) for (const b of outer) { if (a[0] !== b[0] || a !== b) tuples.push([a, b]); }
    if (kind === 'corner') for (const a of outer) for (const x of outer) for (const y of outer) if (x !== y && x !== undo(y)) tuples.push([a, [x, y, undo(x)]]);
    if (kind === 'wing' || kind === 'centre') {
      const own = inner.flat().filter((m) => effect(o, model.go[m]).length);
      if (kind === 'wing') for (const a of own) for (const x of outer) for (const y of outer) if (x[0] !== y[0]) tuples.push([a, [x, y, undo(x)]]);
      if (kind === 'centre') for (const a of own) for (const x of outer) { for (const y of [...own, ...middle]) tuples.push([a, [x, y, undo(x)]]); }
      if (kind === 'centre') for (const a of outer) for (const x of own) for (const y of [...outer, ...middle]) tuples.push([a, [x, y, undo(x)]]);
    }
    const others = model.orbits.map((q, i) => [q, i]).filter(([q, i]) => i !== number && (kind === 'free' ? false : kind === 'wing' ? q.stickers > 1 : true)).map(([q]) => q);
    const fixed = middle.length ? model.sides.map((_, i) => i * model.per + (model.per - 1) / 2) : [];
    const { go } = model, firsts = o.frames.map((t) => t[0]), base = new Map(), test = (moves) => {
      const g = moves.map((m) => go[m]); let n = 0; // look at one sticker of each frame first: most rows move too much and are out at once
      for (const s of firsts) { let q = s; for (const h of g) q = h[q]; if (q !== s) { n++; if (n > want) return; } } if (n !== want && kind !== 'corner' && kind !== 'free') return;
      const p = sequence(model, moves);
      for (const s of fixed) if (p[s] !== s) return; for (const q of others) for (const t of q.frames) if (p[t[0]] !== t[0]) return;
      const e = effect(o, p); if (e.length !== want || e.includes(null)) return; const from = new Map(e); // a ring of three, not a twist in the place
      for (const [a, b] of e) if (o.place[a] === o.place[b] || from.get(from.get(b)) !== a) return;
      const key = e.map((x) => x.join('>')).join(); const old = base.get(key); if (!old || old.moves.length > moves.length) base.set(key, { moves, e });
    };
    const seen = new Set();
    for (const [a, b] of tuples) { const B = Array.isArray(b) ? b : [b], back = B.slice().reverse().map(undo); for (const moves of [[a, ...B, undo(a), ...back], [...B, a, ...back, undo(a)]]) { const k = moves.join(' '); if (!seen.has(k)) { seen.add(k); test(moves); } } }
    // A ring a > b > c is kept as three frame numbers. The same ring has several names (start at b, or look at the turned frames): use the smallest
    const F = o.frames.length, T = o.turns, shift = o.frames.map((t) => (T > 1 ? o.index.get([...t.slice(1), t[0]].join()) : 0)), found = new Map();
    const nameOf = (a, b, c) => { let best = 1e9; for (let k = 0; k < T; k++) { best = Math.min(best, (a * F + b) * F + c, (b * F + c) * F + a, (c * F + a) * F + b); if (T > 1) { a = shift[a]; b = shift[b]; c = shift[c]; } } return best; };
    for (const { moves, e } of base.values()) { const go1 = new Map(e), a = e[0][0], b = go1.get(a), key = nameOf(a, b, go1.get(b)), old = found.get(key); if (!old || old.cost > moves.length) found.set(key, { key, row: moves, before: null, inside: null, cost: moves.length }); }
    // more rings: one turn before and its undo after. at[m][frame] = where the turn m brings this frame
    const setups = mega ? outer : [...outer, ...inner.flat().filter((m) => effect(o, model.go[m]).length)], at = {}; for (const m of setups) at[m] = o.frames.map((t) => o.index.get(t.map((s) => model.go[m][s]).join()));
    const full = F * (F - T) * (F - 2 * T) / (3 * T), enough = mega ? full : 4200; let front = [...found.values()];
    for (let depth = 0; depth < 6 && found.size < full && front.length && found.size < enough; depth++) {
      const next = [];
      for (const r of front) {
        if (found.size >= enough) break; const c = r.key % F, b = Math.floor(r.key / F) % F, a = Math.floor(r.key / F / F), cost = r.cost + 2, last = r.before || r.row[0];
        for (const m of setups) { if (last === undo(m)) continue; const w = at[undo(m)], key = nameOf(w[a], w[b], w[c]), old = found.get(key); if (!old || old.cost > cost) { const n = { key, row: null, before: m, inside: r, cost }; found.set(key, n); next.push(n); } }
      }
      front = next;
    }
    const list = [...found.values()]; for (const r of list) { let c = r.key % F, b = Math.floor(r.key / F) % F, a = Math.floor(r.key / F / F); r.e = []; for (let k = 0; k < T; k++) { r.e.push(a, b, b, c, c, a); if (T > 1) { a = shift[a]; b = shift[b]; c = shift[c]; } } }
    model.library.set(number, list); return list;
  }
  const rowOf = (r) => (r.inside ? [r.before, ...rowOf(r.inside), r.before.endsWith('2') ? r.before : r.before.endsWith("'") ? r.before.slice(0, -1) : r.before + "'"] : r.row);

  // Puts the pieces of one orbit home, three at a time. right(frame, what) = does "what" belong into this frame
  function solveOrbit(model, number, state, right) {
    const o = model.orbits[number], list = libraryFor(model, number), moves = [], T = o.turns, n = state.length; let guard = 0;
    // gain = how many more stickers are right after this row than before. r.e = from, to, from, to ...
    const wrong = () => { for (let i = 0; i < n; i++) if (!right(i, state[i])) return true; return false; }, put = (r) => { const e = r.e, old = []; for (let k = 0; k < e.length; k += 2) old.push(state[e[k]]); for (let k = 0; k < e.length; k += 2) state[e[k + 1]] = old[k / 2]; moves.push(...rowOf(r)); };
    const ok = new Uint8Array(n * n), fill = (s) => { for (let w = 0; w < n; w++) for (let i = 0; i < n; i++) ok[w * n + i] = right(i, s[w]) ? 1 : 0; }; // ok[from * n + to] = this piece belongs there
    const gain = (e, z) => { let g = 0; for (let k = 0; k < z.length; k += 2) g += ok[z[k] * n + e[k + 1]] - ok[z[k + 1] * n + e[k + 1]]; return g; };
    while (wrong()) {
      if (guard++ > 90) return null; fill(state); let best = null, value = 0;
      for (const r of list) { const g = gain(r.e, r.e) / T; if (g <= 0) continue; const v = (g - 0.35) / (r.cost + 1.5); if (v > value) { value = v; best = r; } }
      if (best) { put(best); continue; }
      // nothing helps at once (for example two pieces turned in their places): find a pair
      const hit = (e) => { let k = 0; for (let i = 0; i < e.length; i += 2) if (!ok[e[i] * n + e[i]]) k++; return k; };
      const tries = list.map((r) => [r, hit(r.e), gain(r.e, r.e)]).filter((x) => x[1] && x[2] >= -T).sort((a, b) => b[1] - a[1] || a[0].cost - b[0].cost).slice(0, 120); let pair = null, cheap = 1e9;
      // after the first row the piece of place p comes from place src[p]
      for (const [r, , g] of tries) { const src = Array.from({ length: n }, (_, i) => i); for (let k = 0; k < r.e.length; k += 2) src[r.e[k + 1]] = r.e[k]; for (const q of list) { if (r.cost + q.cost >= cheap) continue; const e = q.e; let h = g; for (let k = 0; k < e.length; k += 2) h += ok[src[e[k]] * n + e[k + 1]] - ok[src[e[k + 1]] * n + e[k + 1]]; if (h > 0) { cheap = r.cost + q.cost; pair = [r, q]; } } }
      if (pair) { put(pair[0]); put(pair[1]); } else if (tries.length) put(tries[guard * 7 % Math.min(40, tries.length)][0]); else return null; // stuck: move the pieces to other places and look again
    }
    return moves;
  }

  const wrongSpots = (model, stickers) => stickers.map((s) => [model.sides[Math.floor(s / model.per)], s % model.per]);
  // Which frame does the piece in each frame belong to? goal[side number] = colour of the finished side
  function readOrbit(model, o, colour, goal) {
    const byColours = new Map(); o.frames.forEach((t, i) => byColours.set(t.map((s) => goal[Math.floor(s / model.per)]).join(), i));
    const state = new Array(o.frames.length), bad = [], used = new Map();
    o.frames.forEach((t, i) => { const w = byColours.get(t.map((s) => colour[s]).join()); if (w === undefined) bad.push(...t); else { state[i] = w; if (used.has(w)) bad.push(...t, ...o.frames[used.get(w)]); used.set(w, i); } });
    return { state, bad: [...new Set(bad)] };
  }
  const oddSwaps = (state) => { const seen = new Uint8Array(state.length); let odd = 0; for (let i = 0; i < state.length; i++) { let n = 0, q = i; while (!seen[q]) { seen[q] = 1; q = state[q]; n++; } if (n && n % 2 === 0) odd ^= 1; } return odd; };
  const nameSides = { U: 'top', D: 'bottom', F: 'front', B: 'back', L: 'left', R: 'right' };
  const say = (model, t, colour) => t.map((s) => colour[s]).join(' + ') + (model.mega ? '' : ' (' + t.map((s) => nameSides[model.sides[Math.floor(s / model.per)]]).join(', ') + ')');

  // The colour of each finished side. Odd cubes: the middle stickers. Even cubes: the corner at the bottom, back and left, and the usual opposite colours
  function goalColours(model, colour) {
    const N = model.size, at = (f, i) => colour[model.sideAt[f] * model.per + i];
    if (N % 2) return CUBE_FACES.map((f) => at(f, (model.per - 1) / 2));
    const last = N - 1, d = at('D', last * N), b = at('B', last * N + last), l = at('L', last * N), op = STANDARD_OPPOSITE; return [op[d], op[l], op[b], d, l, b];
  }

  function solveBigCube(size, faces) {
    const model = modelOf(size), colour = CUBE_FACES.flatMap((f) => faces[f]), goal = goalColours(model, colour), fail = (reason, stickers) => ({ error: UNSOLVABLE_ERROR, reason, spots: wrongSpots(model, stickers || []) });
    if (new Set(goal).size !== 6 || goal.some((c) => !c)) return fail(size % 2 ? 'The six middle stickers must have six different colours.' : 'The corner at the bottom, back and left has two colours that can not touch.');
    const moves = [], cur = cloneFaces(faces), run = (list) => { for (const m of list) { moves.push(m); applyMoveToFaces(cur, size, m); } }, now = () => CUBE_FACES.flatMap((f) => cur[f]);
    const corners = model.orbits.find((o) => o.stickers === 3), first = readOrbit(model, corners, colour, goal); if (first.bad.length) return fail(pieceReason(model, corners, colour, first.bad), first.bad);
    const wings = model.orbits.map((o, i) => [o, i]).filter(([o]) => o.stickers === 2 && o.turns === 1), middles = model.orbits.find((o) => o.stickers === 2 && o.turns === 2), centres = model.orbits.map((o, i) => [o, i]).filter(([o]) => o.stickers === 1);
    for (const o of [...wings.map((w) => w[0]), ...(middles ? [middles] : [])]) { const r = readOrbit(model, o, colour, goal); if (r.bad.length) return fail(pieceReason(model, o, colour, r.bad), r.bad); }
    for (const [o] of centres) { const n = {}; for (const t of o.frames) n[colour[t[0]]] = (n[colour[t[0]]] || 0) + 1; const much = Object.keys(n).find((c) => n[c] > 4); if (much) return fail(`There are ${n[much]} ${much} stickers in the same kind of middle place. Only 4 are possible.`, o.frames.map((t) => t[0]).filter((s) => colour[s] === much)); }
    // 1. an odd number of swapped edge pieces needs one single turn of an inner layer
    for (const [o] of wings) if (oddSwaps(readOrbit(model, o, now(), goal).state)) run([model.inner.flat().find((m) => /R$/.test(m) && effect(o, model.go[m]).length)]);
    // 2. corners (and real middle edges) like on a 3x3
    const c = now(), mid = (size - 1) / 2, last = size - 1, three = {}; CUBE_FACES.forEach((f, k) => { const q = (r, s) => c[k * model.per + r * size + s]; three[f] = size % 2 ? [q(0, 0), q(0, mid), q(0, last), q(mid, 0), goal[k], q(mid, last), q(last, 0), q(last, mid), q(last, last)] : [q(0, 0), goal[k], q(0, last), goal[k], goal[k], goal[k], q(last, 0), goal[k], q(last, last)]; });
    let small = solve3x3FromFaces(three); if (small.error && size % 2 === 0) { [three.U[7], three.F[1], three.U[5], three.R[1]] = [goal[0], goal[1], goal[0], goal[2]]; small = solve3x3FromFaces(three); }
    if (small.error) return { error: UNSOLVABLE_ERROR, reason: small.reason || 'One corner is twisted, or two pieces are swapped.', spots: [] };
    if (small.moves) run(small.moves.trim().split(/\s+/));
    // 3. edge pieces, 4. middle stickers
    for (const [o, i] of wings) { const r = readOrbit(model, o, now(), goal), list = solveOrbit(model, i, r.state, (f, w) => f === w); if (!list) return { error: UNSOLVABLE_ERROR }; run(list); }
    for (const [o, i] of centres) { const col = now(), list = solveOrbit(model, i, o.frames.map((t) => col[t[0]]), (f, w) => goal[Math.floor(o.frames[f][0] / model.per)] === w); if (!list) return { error: UNSOLVABLE_ERROR }; run(list); }
    return { moves: moves.join(' ') };
  }

  function pieceReason(model, o, colour, bad) {
    const set = new Set(bad), t = o.frames.find((f) => f.every((s) => set.has(s))) || o.frames[0], n = new Set(t.map((s) => colour[s])).size, what = o.stickers === 3 ? 'corner' : 'edge';
    return `Look at this ${what}: ${say(model, t, colour)}. ` + (n < t.length ? 'It has the same colour two times.' : 'A real puzzle does not have this piece here, or it is there two times.');
  }

  function solveMegaminxReal(faces) {
    const model = modelOf('megaminx'), colour = MEGAMINX_FACES.flatMap((f) => faces[f]), goal = MEGAMINX_FACES.map((f) => faces[f][0]), moves = [], cur = cloneFaces(faces), run = (list) => { for (const m of list) { moves.push(m); applyMegaminxMove(cur, m); } };
    if (new Set(goal).size !== 12) return { error: UNSOLVABLE_ERROR, reason: 'The twelve middle stickers must have twelve different colours.', spots: MEGAMINX_FACES.map((f) => [f, 0]) };
    const edges = model.orbits.findIndex((o) => o.stickers === 2), corners = model.orbits.findIndex((o) => o.stickers === 3);
    for (const i of [corners, edges]) { const o = model.orbits[i], r = readOrbit(model, o, colour, goal); if (r.bad.length) return { error: UNSOLVABLE_ERROR, reason: pieceReason(model, o, colour, r.bad), spots: wrongSpots(model, r.bad) }; if (!possible(o, r.state)) return { error: UNSOLVABLE_ERROR, reason: o.stickers === 3 ? 'One corner is twisted in its place, or two corners are swapped.' : 'One edge is flipped in its place, or two edges are swapped.', spots: [] }; }
    for (const i of [edges, corners]) { const o = model.orbits[i], list = solveOrbit(model, i, readOrbit(model, o, MEGAMINX_FACES.flatMap((f) => cur[f]), goal).state, (f, w) => f === w); if (!list) return { error: UNSOLVABLE_ERROR }; run(list); }
    return { moves: moves.join(' ') };
  }
  // no single twist, no single swap
  function possible(o, state) {
    const at = new Map(); o.frames.forEach((t, i) => at.set(t.join(), i)); const shift = (i) => { const t = o.frames[i]; return at.get([...t.slice(1), t[0]].join()); }, places = [...new Set(o.place)]; let twist = 0; const next = {}, main = {};
    o.frames.forEach((t, i) => { const p = o.place[i]; if (t[0] === p) main[p] = i; });
    for (const p of places) { const w = state[main[p]]; next[p] = o.place[w]; let k = 0, f = main[o.place[w]]; while (f !== w && k < 5) { f = shift(f); k++; } twist += k; }
    let odd = 0; const seen = new Set(); for (const p of places) { let n = 0, q = p; while (!seen.has(q)) { seen.add(q); q = next[q]; n++; } if (n && n % 2 === 0) odd ^= 1; } return twist % o.turns === 0 && !odd;
  }

  // Skewb and Pyraminx are small: search from both ends until the two searches meet. That is the shortest way
  function twoWaySearch(start, goal, moves, kind, sides, per, limit) {
    const total = sides.length * per, perm = moves.map((m) => { const f = {}; sides.forEach((s, i) => { f[s] = Array.from({ length: per }, (_, q) => i * per + q); }); applyCornerTurn(kind, f, m); return sides.flatMap((s) => f[s]); });
    if (start === goal) return []; const A = new Map([[start, '']]), B = new Map([[goal, '']]); let a = [start], b = [goal]; const back = moves.map((m) => moves.indexOf(m.endsWith("'") ? m[0] : m + "'"));
    const step = (list, mine, other) => { const next = []; for (const s of list) { const way = mine.get(s), lastMove = way ? moves[way.charCodeAt(way.length - 1) - 48][0] : ''; for (let k = 0; k < moves.length; k++) { if (moves[k][0] === lastMove) continue; const p = perm[k]; let t = ''; for (let i = 0; i < total; i++) t += s[p[i]]; if (mine.has(t)) continue; mine.set(t, way + String.fromCharCode(48 + k)); if (other.has(t)) return { hit: t }; next.push(t); } } return next; };
    for (let d = 0; d < limit; d++) {
      const mineFirst = a.length <= b.length, r = mineFirst ? step(a, A, B) : step(b, B, A);
      if (r.hit) return [...[...A.get(r.hit)].map((c) => moves[c.charCodeAt(0) - 48]), ...[...B.get(r.hit)].reverse().map((c) => moves[back[c.charCodeAt(0) - 48]])];
      if (mineFirst) a = r; else b = r; if (!r.length) return null;
    }
    return null;
  }
  const letters = (list) => { const names = [...new Set(list)], m = {}; names.forEach((c, i) => { m[c] = String.fromCharCode(97 + i); }); return m; };
  const cubeTurnsAll = () => { const out = [], seen = new Set(), f0 = Object.fromEntries(CUBE_FACES.map((f) => [f, Array(4).fill(f)])); for (const seq of ROT_SEQUENCES_2X2) { const f = cloneFaces(f0); for (const s of seq) (s === 'x' ? rot2x2X : s === 'y' ? rot2x2Y : rot2x2Z)(f); const k = CUBE_FACES.map((q) => f[q][0]); if (!seen.has(k.join())) { seen.add(k.join()); out.push(Object.fromEntries(CUBE_FACES.map((q, i) => [q, k[i]]))); } } return out; };

  function solveSkewbReal(faces) {
    const sides = ['U', 'D', 'F', 'B', 'L', 'R'], fixed = [['U4', 'R1', 'F2'], ['U1', 'L1', 'B2'], ['D1', 'F3', 'L4'], ['D4', 'B3', 'R4']], free = [['U3', 'F1', 'L2'], ['U2', 'B1', 'R2'], ['D2', 'R3', 'F4'], ['D3', 'L3', 'B4']], at = (s) => faces[s[0]][s[1]];
    const std = { U: 'white', D: 'yellow', F: 'green', B: 'blue', L: 'orange', R: 'red' }, spots = (t) => t.map((s) => [s[0], +s[1]]), key = (l) => l.slice().sort().join(' + ');
    const real = new Set([...fixed, ...free].map((t) => key(t.map((s) => std[s[0]])))), seen = new Set();
    for (const t of [...fixed, ...free]) { const k = key(t.map(at)); if (!real.has(k) || seen.has(k)) return { error: UNSOLVABLE_ERROR, reason: `Look at this corner: ${t.map(at).join(' + ')}. ` + (real.has(k) ? 'It is there two times.' : 'A real Skewb does not have it.'), spots: spots(t) }; seen.add(k); }
    if (new Set(sides.map((f) => faces[f][0])).size !== 6) return { error: UNSOLVABLE_ERROR, reason: 'The six middle squares must have six different colours.', spots: sides.map((f) => [f, 0]) };
    const goals = cubeTurnsAll().map((turned) => Object.fromEntries(sides.map((f) => [f, std[turned[f]]]))).filter((g) => fixed.every((t) => key(t.map((s) => g[s[0]])) === key(t.map(at))));
    let best = null; const code = letters(sides.map((f) => std[f])), start = sides.map((f) => faces[f].map((c) => code[c]).join('')).join('');
    for (const g of goals) { const way = twoWaySearch(start, sides.map((f) => code[g[f]].repeat(5)).join(''), ['R', "R'", 'U', "U'", 'L', "L'", 'B', "B'"], 'skewb', sides, 5, 11); if (way && (!best || way.length < best.length)) best = way; }
    return best ? { moves: best.join(' ') } : { error: UNSOLVABLE_ERROR, reason: 'One corner is twisted, or two middle squares are swapped.', spots: [] };
  }

  function solvePyraminxReal(faces) {
    const sides = ['U', 'L', 'R', 'B'], at = (s) => faces[s[0]][s[1]], spots = (t) => t.map((s) => [s[0], +s[1]]), tips = { u: ['U0', 'L0', 'R0'], l: ['U4', 'L8', 'B8'], r: ['U8', 'R4', 'B4'], b: ['L4', 'R8', 'B0'] }, axis = { u: ['U2', 'L2', 'R2'], l: ['U5', 'L7', 'B7'], r: ['U7', 'R5', 'B5'], b: ['L5', 'R7', 'B2'] };
    const colours = [...new Set(sides.flatMap((f) => faces[f]))], goal = {}, miss = {};
    for (const k in axis) { const c = axis[k].map(at); if (new Set(c).size !== 3) return { error: UNSOLVABLE_ERROR, reason: `Look at this corner: ${c.join(' + ')}. It must have three different colours.`, spots: spots(axis[k]) }; miss[k] = colours.find((x) => !c.includes(x)); }
    // the corner that lacks a colour stands opposite to the side with this colour
    [goal.B, goal.R, goal.L, goal.U] = [miss.u, miss.l, miss.r, miss.b]; if (new Set(Object.values(goal)).size !== 4) return { error: UNSOLVABLE_ERROR, reason: 'Two of the four big corners have the same colours.', spots: Object.values(axis).flatMap(spots) };
    const moves = [], cur = cloneFaces(faces);
    for (const k in tips) { const want = axis[k].map((s) => cur[s[0]][s[1]]), ok = () => tips[k].every((s, i) => cur[s[0]][s[1]] === want[i]); if (!ok()) { applyCornerTurn('pyraminx', cur, k); if (ok()) moves.push(k); else { applyCornerTurn('pyraminx', cur, k); if (!ok()) return { error: UNSOLVABLE_ERROR, reason: `Look at this tip: ${tips[k].map(at).join(' + ')}. Its colours do not fit to the corner behind it.`, spots: spots(tips[k]) }; moves.push(k + "'"); } } }
    const code = letters(sides.map((f) => goal[f])), way = twoWaySearch(sides.map((f) => cur[f].map((c) => code[c]).join('')).join(''), sides.map((f) => code[goal[f]].repeat(9)).join(''), ['U', "U'", 'L', "L'", 'R', "R'", 'B', "B'"], 'pyraminx', sides, 9, 11);
    return way ? { moves: [...way, ...moves].join(' ') } : { error: UNSOLVABLE_ERROR, reason: 'Two edges are swapped, or one piece is flipped or twisted.', spots: [] };
  }

  // 3x3: says which piece is wrong before the search starts
  function check3x3(faces) {
    const model = modelOf(3), colour = CUBE_FACES.flatMap((f) => faces[f]), goal = CUBE_FACES.map((f) => faces[f][4]);
    if (new Set(goal).size !== 6) return { reason: 'The six middle stickers must have six different colours.', spots: CUBE_FACES.map((f) => [f, 4]) };
    const states = []; for (const o of model.orbits) { const r = readOrbit(model, o, colour, goal); if (r.bad.length) return { reason: pieceReason(model, o, colour, r.bad), spots: wrongSpots(model, r.bad) }; states.push([o, r.state]); }
    let odd = 0; for (const [o, s] of states) { const twist = twistOf(model, o, s); if (twist.turned) return { reason: o.stickers === 3 ? 'One corner is twisted in its place.' : 'One edge is flipped in its place.', spots: [] }; odd ^= twist.odd; }
    return odd ? { reason: 'Two pieces are swapped.', spots: [] } : null;
  }
  function twistOf(model, o, state) {
    // the sticker that counts for the twist: on the top or bottom, or for edges of the middle layer on the front or back
    const side = (s) => CUBE_FACES[Math.floor(s / model.per)], mainSticker = (t) => t.find((s) => 'UD'.includes(side(s))) ?? t.find((s) => 'FB'.includes(side(s)));
   
    const at = new Map(); o.frames.forEach((t, i) => at.set(t.join(), i)); const main = {}, next = {}; o.frames.forEach((t, i) => { if (t[0] === mainSticker(t)) main[o.place[i]] = i; }); let twist = 0, odd = 0;
    for (const p in main) { const w = state[main[p]], to = o.place[w]; next[p] = String(to); let k = 0, t = o.frames[main[to]]; while (at.get(t.join()) !== w && k < 5) { t = [...t.slice(1), t[0]]; k++; } twist += k; }
    const seen = new Set(); for (const p in main) { let n = 0, q = p; while (!seen.has(q)) { seen.add(q); q = next[q]; n++; } if (n && n % 2 === 0) odd ^= 1; } return { turned: twist % o.turns !== 0, odd };
  }

  // A scanned side can be turned in the picture. These helpers find the one way in which all sides fit together
  function turnFace(list, N, quarter) { let a = list.slice(); for (let t = 0; t < (quarter % 4 + 4) % 4; t++) a = a.map((_, i) => a[(N - 1 - i % N) * N + Math.floor(i / N)]); return a; }
  // returns { faces, turns, ways }: the turned sides, how far each side was turned, and how many different real cubes fit (1 = sure)
  function fitScan(N, faces) {
    if (typeof N !== 'number' || N < 2 || N > 10) return null;
    const ring = [0, N - 1, N * N - 1, N * N - N], where = { U: 0, R: 1, F: 2, D: 3, L: 4, B: 5 }, per = N * N, model = modelOf(3);
    const small = (list) => [0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => list[(i % 3) * (N - 1) / 2 + Math.floor(i / 3) * (N - 1) / 2 * N]);
    const shapes = {}; for (const f of CUBE_FACES) shapes[f] = [0, 1, 2, 3].map((q) => turnFace(faces[f], N, q));
    const base = CUBE_FACES.map((f) => faces[f][N % 2 ? (per - 1) / 2 : 0]), cornerSpots = [['U', 2, 'F', 1, 'R', 0], ['U', 3, 'F', 0, 'L', 1], ['U', 1, 'B', 0, 'R', 1], ['U', 0, 'B', 1, 'L', 0], ['D', 1, 'F', 2, 'R', 3], ['D', 0, 'F', 3, 'L', 2], ['D', 2, 'B', 3, 'R', 2], ['D', 3, 'B', 2, 'L', 3]];
    const real = new Set(), hand = [['white', 'green', 'red'], ['white', 'red', 'blue'], ['white', 'blue', 'orange'], ['white', 'orange', 'green'], ['yellow', 'red', 'green'], ['yellow', 'blue', 'red'], ['yellow', 'orange', 'blue'], ['yellow', 'green', 'orange']];
    // allowed corners, read clockwise. An odd cube has its own middles, an even cube has the usual colours
    if (N % 2) { const c = Object.fromEntries(CUBE_FACES.map((f, i) => [f, base[i]])); for (const t of ['URF', 'UFL', 'ULB', 'UBR', 'DFR', 'DLF', 'DBL', 'DRB']) for (let k = 0; k < 3; k++) real.add([0, 1, 2].map((i) => c[t[(i + k) % 3]]).join()); }
    else for (const t of hand) for (let k = 0; k < 3; k++) real.add([0, 1, 2].map((i) => [t[0], t[2], t[1]][(i + k) % 3]).join());
    const clockwise = cornerSpots.map((s) => { const n = s[0] + s[2] + s[4]; return ['UFL', 'UBR', 'DFR', 'DBL'].includes(n) ? [0, 2, 4] : [0, 4, 2]; });
    const found = [], turns = {}, order = ['U', 'F', 'R', 'L', 'B', 'D'];
    const fits = () => { const seen = new Set(); for (let i = 0; i < 8; i++) { const s = cornerSpots[i], t = clockwise[i]; if (s.some((x, k) => k % 2 === 0 && turns[x] === undefined)) continue; const c = t.map((k) => shapes[s[k]][turns[s[k]]][ring[s[k + 1]]]), key = c.join(), same = c.slice().sort().join(); if (!real.has(key) || seen.has(same)) return false; seen.add(same); } return true; };
    const go = (k) => {
      if (k === 6) { const f = Object.fromEntries(CUBE_FACES.map((q) => [q, shapes[q][turns[q]]])); if (N % 2 && check3x3(Object.fromEntries(CUBE_FACES.map((q) => [q, small(f[q])])))) return; if (N === 2 && !validate2x2Faces(f)) return; if (N > 3 && !edgesFit(N, f)) return; const key = JSON.stringify(f); if (!found.some((x) => x.key === key)) found.push({ key, faces: f, turns: { ...turns }, sum: CUBE_FACES.reduce((n, q) => n + (turns[q] ? 1 : 0), 0) }); return; }
      for (let q = 0; q < 4; q++) { turns[order[k]] = q; if (fits()) go(k + 1); } delete turns[order[k]];
    };
    go(0); found.sort((a, b) => a.sum - b.sum); return found.length ? { faces: found[0].faces, turns: found[0].turns, ways: found.length } : null;
  }
  function edgesFit(N, faces) { const model = modelOf(N), colour = CUBE_FACES.flatMap((f) => faces[f]), goal = goalColours(model, colour); if (new Set(goal).size !== 6 || goal.some((c) => !c)) return false; return model.orbits.every((o) => o.stickers === 1 || !readOrbit(model, o, colour, goal).bad.length); }

  function solveCube(size, faces) {
    const fail = (reason, spots) => ({ success: false, error: UNSOLVABLE_ERROR, reason: reason || 'Look at every side again. One or more stickers have the wrong colour.', spots: spots || [] });
    const keys = size === 'pyraminx' ? ['U', 'L', 'R', 'B'] : size === 'megaminx' ? MEGAMINX_FACES : ['U', 'D', 'F', 'B', 'L', 'R'], per = size === 'pyraminx' ? 9 : size === 'megaminx' ? 11 : size === 'skewb' ? 5 : size * size;
    if (!faces || !(per > 0) || keys.some((f) => !faces[f] || faces[f].length !== per)) return fail('Some sides are missing.');
    const counts = {}, empty = [];
    for (const f of keys) for (let i = 0; i < per; i++) { const c = faces[f][i]; if (!c || c === 'grey') { if (empty.length < 60) empty.push([f, i]); } else counts[c] = (counts[c] || 0) + 1; }
    if (empty.length) return fail('Some stickers are still grey. Give every sticker a colour.', empty);
    const names = Object.keys(counts), much = names.filter((c) => counts[c] > per), few = names.filter((c) => counts[c] < per);
    if (much.length || few.length || names.length !== keys.length) {
      const list = [...much.map((c) => `${counts[c] - per} ${c} too many`), ...few.map((c) => `${per - counts[c]} ${c} too few`)];
      return fail(names.length < keys.length ? `Only ${names.length} colours are there. This puzzle needs ${keys.length}.` : `Every colour must be there ${per} times. Now there are: ${list.join(', ')}.`);
    }
    if (checkFacesSolved(size, faces)) return { success: true, alreadySolved: true, moves: '', moveCount: 0, steps: [] };

    let sol;
    if (size === 2) {
      // first look if this 2x2 is possible: the search for an impossible one would never end
      const model = modelOf(2), colour = CUBE_FACES.flatMap((f) => faces[f]), goal = goalColours(model, colour), o = model.orbits[0];
      if (new Set(goal).size !== 6 || !goal.every(Boolean)) return fail('The corner at the bottom, back and left has two colours that can not touch.', [['D', 2], ['B', 3], ['L', 2]]);
      const r = readOrbit(model, o, colour, goal); if (r.bad.length) return fail(pieceReason(model, o, colour, r.bad), wrongSpots(model, r.bad));
      if (twistOf(model, o, r.state).turned) return fail('One corner is twisted in its place.');
      sol = solve2x2FromFaces(faces);
    }
    else if (size === 3) sol = solve3x3FromFaces(faces);
    else if (size === 'pyraminx') sol = solvePyraminxReal(faces);
    else if (size === 'skewb') sol = solveSkewbReal(faces);
    else if (size === 'megaminx') sol = solveMegaminxReal(faces);
    else if (size <= 10) sol = solveBigCube(size, faces);
    else sol = solveOuterOnly(size, faces);
    if (!sol || sol.error) return fail(sol && sol.reason, sol && sol.spots);

    const cleanMoves = (size === 'pyraminx' || size === 'skewb') ? optimizeOrder3Moves(sol.moves || '') : size === 'megaminx' ? optimizeMegaminxMoves(sol.moves || '') : optimizeMoves(sol.moves || '');
    const moveList = cleanMoves ? cleanMoves.trim().split(/\s+/) : [], cur = cloneFaces(faces), steps = [];
    // every answer is played on a copy of the puzzle first: only an answer that really solves it is shown
    moveList.forEach((m, i) => { const before = steps.length ? steps[steps.length - 1].facesAfter : cloneFaces(cur); applyMoveToFaces(cur, size, m); steps.push({ stepNumber: i + 1, totalSteps: moveList.length, move: m, explanation: explainMove(m, size), facesBefore: before, facesAfter: cloneFaces(cur) }); });
    if (!checkFacesSolved(size, cur)) return fail();
    return { success: true, alreadySolved: false, moves: cleanMoves, moveCount: moveList.length, steps };
  }

  // 100x100 and 1000x1000: only the outer layers can be solved
  function solveOuterOnly(N, faces) {
    const last = N - 1, mid = N >> 1, three = {}; for (const f of CUBE_FACES) three[f] = [0, mid, last].flatMap((r) => [0, mid, last].map((c) => faces[f][r * N + c]));
    const sol = solve3x3FromFaces(three), text = `The ${N}x${N} works only when its outer layers were turned. The inner layers of this one are mixed too.`; if (sol.error) return { error: sol.error, reason: text };
    const v = cloneFaces(faces); for (const m of (sol.moves || '').trim().split(/\s+/).filter(Boolean)) applyMoveToFaces(v, N, m); return checkFacesSolved(N, v) ? sol : { error: UNSOLVABLE_ERROR, reason: text };
  }

  // makes the tables ready before they are needed
  function warm(size) {
    if (size === 3 || size === undefined || (typeof size === 'number' && size > 3 && size <= 10)) { if (CubeClass && CubeClass.initSolver) CubeClass.initSolver(); }
    if (size === 'megaminx' || (typeof size === 'number' && size > 3 && size <= 7)) { const model = modelOf(size); model.orbits.forEach((o, i) => { if (size === 'megaminx' || (o.stickers < 3 && o.turns === 1)) libraryFor(model, i); }); }
  }
  // which sides touch the edges of this side: megaminx sticker 1 to 5 -> side
  function sidesOf(face) { const model = modelOf('megaminx'), o = model.orbits.find((q) => q.stickers === 2), at = model.sideAt[face] * 11, out = []; for (let k = 1; k <= 5; k++) { const t = o.frames.find((f) => f[0] === at + k); out[k] = model.sides[Math.floor(t[1] / 11)]; } return out; }

  // --- DISPATCHER OBJECT ---
  const CubeSolver = {
    CubeClass: CubeClass,
    init: function() {
        if (CubeClass && CubeClass.initSolver) {
            CubeClass.initSolver();
        }
    },
    optimizeMoves: optimizeMoves,
    explainMove: explainMove,
    solve2x2: solve2x2Raw,
    applyMoveToFaces: applyMoveToFaces,
    solveCube: solveCube,
    fitScan: fitScan,
    warm: warm,
    applyCornerTurn: applyCornerTurn,
    sidesOf: sidesOf,
    turnFace: turnFace,
    checkFacesSolved: checkFacesSolved,
    cloneFaces: cloneFaces
  };

  RootScope.CubeSolver = CubeSolver;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = CubeSolver;
  }
})(typeof window !== 'undefined' ? window : (typeof global !== 'undefined' ? global : this));
