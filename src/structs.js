"use strict";
// Mathematical structures - will be implemented in task 2
// This is a placeholder to establish the directory structure
var __generator = (this && this.__generator) || function (thisArg, body) {
    var _ = { label: 0, sent: function() { if (t[0] & 1) throw t[1]; return t[1]; }, trys: [], ops: [] }, f, y, t, g = Object.create((typeof Iterator === "function" ? Iterator : Object).prototype);
    return g.next = verb(0), g["throw"] = verb(1), g["return"] = verb(2), typeof Symbol === "function" && (g[Symbol.iterator] = function() { return this; }), g;
    function verb(n) { return function (v) { return step([n, v]); }; }
    function step(op) {
        if (f) throw new TypeError("Generator is already executing.");
        while (g && (g = 0, op[0] && (_ = 0)), _) try {
            if (f = 1, y && (t = op[0] & 2 ? y["return"] : op[0] ? y["throw"] || ((t = y["return"]) && t.call(y), 0) : y.next) && !(t = t.call(y, op[1])).done) return t;
            if (y = 0, t) op = [op[0] & 2, t.value];
            switch (op[0]) {
                case 0: case 1: t = op; break;
                case 4: _.label++; return { value: op[1], done: false };
                case 5: _.label++; y = op[1]; op = [0]; continue;
                case 7: op = _.ops.pop(); _.trys.pop(); continue;
                default:
                    if (!(t = _.trys, t = t.length > 0 && t[t.length - 1]) && (op[0] === 6 || op[0] === 2)) { _ = 0; continue; }
                    if (op[0] === 3 && (!t || (op[1] > t[0] && op[1] < t[3]))) { _.label = op[1]; break; }
                    if (op[0] === 6 && _.label < t[1]) { _.label = t[1]; t = op; break; }
                    if (t && _.label < t[2]) { _.label = t[2]; _.ops.push(op); break; }
                    if (t[2]) _.ops.pop();
                    _.trys.pop(); continue;
            }
            op = body.call(thisArg, _);
        } catch (e) { op = [6, e]; y = 0; } finally { f = t = 0; }
        if (op[0] & 5) throw op[1]; return { value: op[0] ? op[1] : void 0, done: true };
    }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.BoundingBox = exports.BoundingSphere = exports.Matrix4 = exports.Quaternion = exports.Vector = void 0;
var Vector = /** @class */ (function () {
    function Vector(x, y, z, w) {
        this.x = x;
        this.y = y;
        this.z = z;
        this.w = w;
    }
    Vector.prototype[Symbol.iterator] = function () {
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0: return [4 /*yield*/, this.x];
                case 1:
                    _a.sent();
                    return [4 /*yield*/, this.y];
                case 2:
                    _a.sent();
                    if (!(this.z !== undefined && this.z !== null)) return [3 /*break*/, 4];
                    return [4 /*yield*/, this.z];
                case 3:
                    _a.sent();
                    _a.label = 4;
                case 4:
                    if (!(this.w !== undefined && this.w !== null)) return [3 /*break*/, 6];
                    return [4 /*yield*/, this.w];
                case 5:
                    _a.sent();
                    _a.label = 6;
                case 6: return [2 /*return*/];
            }
        });
    };
    Vector.prototype.toString = function () {
        var s = "".concat(this.x.toFixed(4), " ").concat(this.y.toFixed(4));
        if (this.z !== undefined && this.z !== null) {
            s += " ".concat(this.z.toFixed(4));
        }
        if (this.w !== undefined && this.w !== null) {
            s += " ".concat(this.w.toFixed(4));
        }
        return s;
    };
    Vector.prototype.toJSON = function () {
        return Array.from(this);
    };
    // Safe mathematical operations that handle undefined values
    Vector.prototype.add = function (other) {
        var _a, _b, _c, _d;
        var result = new Vector(this.x + other.x, this.y + other.y, ((_a = this.z) !== null && _a !== void 0 ? _a : 0) + ((_b = other.z) !== null && _b !== void 0 ? _b : 0));
        if (this.w !== undefined || other.w !== undefined) {
            result.w = ((_c = this.w) !== null && _c !== void 0 ? _c : 0) + ((_d = other.w) !== null && _d !== void 0 ? _d : 0);
        }
        return result;
    };
    Vector.prototype.subtract = function (other) {
        var _a, _b, _c, _d;
        var result = new Vector(this.x - other.x, this.y - other.y, ((_a = this.z) !== null && _a !== void 0 ? _a : 0) - ((_b = other.z) !== null && _b !== void 0 ? _b : 0));
        if (this.w !== undefined || other.w !== undefined) {
            result.w = ((_c = this.w) !== null && _c !== void 0 ? _c : 0) - ((_d = other.w) !== null && _d !== void 0 ? _d : 0);
        }
        return result;
    };
    Vector.prototype.multiply = function (scalar) {
        var _a;
        var result = new Vector(this.x * scalar, this.y * scalar, ((_a = this.z) !== null && _a !== void 0 ? _a : 0) * scalar);
        if (this.w !== undefined) {
            result.w = this.w * scalar;
        }
        return result;
    };
    Vector.prototype.length = function () {
        var _a, _b, _c, _d;
        return Math.sqrt(this.x * this.x +
            this.y * this.y +
            ((_a = this.z) !== null && _a !== void 0 ? _a : 0) * ((_b = this.z) !== null && _b !== void 0 ? _b : 0) +
            ((_c = this.w) !== null && _c !== void 0 ? _c : 0) * ((_d = this.w) !== null && _d !== void 0 ? _d : 0));
    };
    Vector.prototype.normalize = function () {
        var _a;
        var len = this.length();
        if (len === 0) {
            return new Vector(0, 0, 0);
        }
        var result = new Vector(this.x / len, this.y / len, ((_a = this.z) !== null && _a !== void 0 ? _a : 0) / len);
        if (this.w !== undefined) {
            result.w = this.w / len;
        }
        return result;
    };
    Vector.prototype.dot = function (other) {
        var _a, _b, _c, _d;
        return this.x * other.x +
            this.y * other.y +
            ((_a = this.z) !== null && _a !== void 0 ? _a : 0) * ((_b = other.z) !== null && _b !== void 0 ? _b : 0) +
            ((_c = this.w) !== null && _c !== void 0 ? _c : 0) * ((_d = other.w) !== null && _d !== void 0 ? _d : 0);
    };
    Vector.lerp = function (vec1, vec2, weight) {
        var _a, _b, _c, _d;
        if (weight < 0.005) {
            return vec1;
        }
        if (weight > 0.995) {
            return vec2;
        }
        var z1 = (_a = vec1.z) !== null && _a !== void 0 ? _a : 0;
        var z2 = (_b = vec2.z) !== null && _b !== void 0 ? _b : 0;
        var w1 = (_c = vec1.w) !== null && _c !== void 0 ? _c : 0;
        var w2 = (_d = vec2.w) !== null && _d !== void 0 ? _d : 0;
        var result = new Vector(vec1.x + (vec2.x - vec1.x) * weight, vec1.y + (vec2.y - vec1.y) * weight, z1 + (z2 - z1) * weight);
        // Only set w if either vector has a w component
        if (vec1.w !== undefined || vec2.w !== undefined) {
            result.w = w1 + (w2 - w1) * weight;
        }
        return result;
    };
    return Vector;
}());
exports.Vector = Vector;
var Quaternion = /** @class */ (function () {
    function Quaternion(x, y, z, w) {
        this.x = x;
        this.y = y;
        this.z = z;
        this.w = w;
    }
    Quaternion.prototype[Symbol.iterator] = function () {
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0: return [4 /*yield*/, this.x];
                case 1:
                    _a.sent();
                    return [4 /*yield*/, this.y];
                case 2:
                    _a.sent();
                    return [4 /*yield*/, this.z];
                case 3:
                    _a.sent();
                    return [4 /*yield*/, this.w];
                case 4:
                    _a.sent();
                    return [2 /*return*/];
            }
        });
    };
    Quaternion.prototype.multiply = function (other) {
        // Ensure we don't multiply by NaN or undefined
        var multiplier = isNaN(other) ? 1.0 : other;
        this.x *= multiplier;
        this.y *= multiplier;
        this.z *= multiplier;
        this.w *= multiplier;
        return this;
    };
    // Safe normalization that handles zero-length quaternions
    Quaternion.prototype.normalize = function () {
        var length = Math.sqrt(this.x * this.x + this.y * this.y + this.z * this.z + this.w * this.w);
        if (length === 0) {
            // Return identity quaternion for zero-length quaternion
            return new Quaternion(0, 0, 0, 1);
        }
        return new Quaternion(this.x / length, this.y / length, this.z / length, this.w / length);
    };
    Quaternion.prototype.toString = function () {
        return "".concat(this.x.toFixed(4), " ").concat(this.y.toFixed(4), " ").concat(this.z.toFixed(4), " ").concat(this.w.toFixed(4));
    };
    Quaternion.prototype.toJSON = function () {
        return Array.from(this);
    };
    Quaternion.slerp = function (quat1, quat2, weight) {
        if (weight < 0.005) {
            return quat1;
        }
        if (weight > 0.995) {
            return quat2;
        }
        var epsilon = 1e-6;
        var cosOmega = quat1.x * quat2.x + quat1.y * quat2.y + quat1.z * quat2.z + quat1.w * quat2.w;
        var flip = false;
        if (cosOmega < 0.0) {
            flip = true;
            cosOmega = -cosOmega;
        }
        var s1, s2;
        if (cosOmega > (1.0 - epsilon)) {
            s1 = 1.0 - weight;
            s2 = flip ? -weight : weight;
        }
        else {
            var omega = Math.acos(cosOmega);
            var invSinOmega = 1 / Math.sin(omega);
            s1 = Math.sin((1.0 - weight) * omega) * invSinOmega;
            s2 = flip ? -Math.sin(weight * omega) * invSinOmega : Math.sin(weight * omega) * invSinOmega;
        }
        return new Quaternion(s1 * quat1.x + s2 * quat2.x, s1 * quat1.y + s2 * quat2.y, s1 * quat1.z + s2 * quat2.z, s1 * quat1.w + s2 * quat2.w);
    };
    return Quaternion;
}());
exports.Quaternion = Quaternion;
var Matrix4 = /** @class */ (function () {
    function Matrix4() {
        var values = [];
        for (var _i = 0; _i < arguments.length; _i++) {
            values[_i] = arguments[_i];
        }
        if (values.length === 16) {
            this.a = values[0], this.b = values[1], this.c = values[2], this.d = values[3], this.e = values[4], this.f = values[5], this.g = values[6], this.h = values[7], this.i = values[8], this.j = values[9], this.k = values[10], this.l = values[11], this.m = values[12], this.n = values[13], this.o = values[14], this.p = values[15];
        }
        else {
            // Identity matrix
            this.a = this.f = this.k = this.p = 1.0;
            this.b = this.c = this.d = this.e = this.g = this.h =
                this.i = this.j = this.l = this.m = this.n = this.o = 0.0;
        }
    }
    Matrix4.prototype.getItem = function (index) {
        var values = [
            this.a, this.b, this.c, this.d,
            this.e, this.f, this.g, this.h,
            this.i, this.j, this.k, this.l,
            this.m, this.n, this.o, this.p
        ];
        return values[index];
    };
    Matrix4.prototype.setItem = function (index, value) {
        var values = [
            this.a, this.b, this.c, this.d,
            this.e, this.f, this.g, this.h,
            this.i, this.j, this.k, this.l,
            this.m, this.n, this.o, this.p
        ];
        values[index] = value;
        this.a = values[0], this.b = values[1], this.c = values[2], this.d = values[3], this.e = values[4], this.f = values[5], this.g = values[6], this.h = values[7], this.i = values[8], this.j = values[9], this.k = values[10], this.l = values[11], this.m = values[12], this.n = values[13], this.o = values[14], this.p = values[15];
    };
    Matrix4.prototype[Symbol.iterator] = function () {
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0: return [4 /*yield*/, this.a];
                case 1:
                    _a.sent();
                    return [4 /*yield*/, this.b];
                case 2:
                    _a.sent();
                    return [4 /*yield*/, this.c];
                case 3:
                    _a.sent();
                    return [4 /*yield*/, this.d];
                case 4:
                    _a.sent();
                    return [4 /*yield*/, this.e];
                case 5:
                    _a.sent();
                    return [4 /*yield*/, this.f];
                case 6:
                    _a.sent();
                    return [4 /*yield*/, this.g];
                case 7:
                    _a.sent();
                    return [4 /*yield*/, this.h];
                case 8:
                    _a.sent();
                    return [4 /*yield*/, this.i];
                case 9:
                    _a.sent();
                    return [4 /*yield*/, this.j];
                case 10:
                    _a.sent();
                    return [4 /*yield*/, this.k];
                case 11:
                    _a.sent();
                    return [4 /*yield*/, this.l];
                case 12:
                    _a.sent();
                    return [4 /*yield*/, this.m];
                case 13:
                    _a.sent();
                    return [4 /*yield*/, this.n];
                case 14:
                    _a.sent();
                    return [4 /*yield*/, this.o];
                case 15:
                    _a.sent();
                    return [4 /*yield*/, this.p];
                case 16:
                    _a.sent();
                    return [2 /*return*/];
            }
        });
    };
    Matrix4.prototype.toString = function () {
        return ("".concat(this.a.toFixed(4), " ").concat(this.b.toFixed(4), " ").concat(this.c.toFixed(4), " ").concat(this.d.toFixed(4), "\n") +
            "".concat(this.e.toFixed(4), " ").concat(this.f.toFixed(4), " ").concat(this.g.toFixed(4), " ").concat(this.h.toFixed(4), "\n") +
            "".concat(this.i.toFixed(4), " ").concat(this.j.toFixed(4), " ").concat(this.k.toFixed(4), " ").concat(this.l.toFixed(4), "\n") +
            "".concat(this.m.toFixed(4), " ").concat(this.n.toFixed(4), " ").concat(this.o.toFixed(4), " ").concat(this.p.toFixed(4)));
    };
    Matrix4.prototype.toJSON = function () {
        return Array.from(this);
    };
    Matrix4.prototype.multiply = function (other) {
        return new Matrix4(this.a * other.a + this.b * other.e + this.c * other.i + this.d * other.m, this.a * other.b + this.b * other.f + this.c * other.j + this.d * other.n, this.a * other.c + this.b * other.g + this.c * other.k + this.d * other.o, this.a * other.d + this.b * other.h + this.c * other.l + this.d * other.p, this.e * other.a + this.f * other.e + this.g * other.i + this.h * other.m, this.e * other.b + this.f * other.f + this.g * other.j + this.h * other.n, this.e * other.c + this.f * other.g + this.g * other.k + this.h * other.o, this.e * other.d + this.f * other.h + this.g * other.l + this.h * other.p, this.i * other.a + this.j * other.e + this.k * other.i + this.l * other.m, this.i * other.b + this.j * other.f + this.k * other.j + this.l * other.n, this.i * other.c + this.j * other.g + this.k * other.k + this.l * other.o, this.i * other.d + this.j * other.h + this.k * other.l + this.l * other.p, this.m * other.a + this.n * other.e + this.o * other.i + this.p * other.m, this.m * other.b + this.n * other.f + this.o * other.j + this.p * other.n, this.m * other.c + this.n * other.g + this.o * other.k + this.p * other.o, this.m * other.d + this.n * other.h + this.o * other.l + this.p * other.p);
    };
    Matrix4.prototype.inverse = function () {
        var d = ((this.a * this.f - this.e * this.b) * (this.k * this.p - this.o * this.l) -
            (this.a * this.j - this.i * this.b) * (this.g * this.p - this.o * this.h) +
            (this.a * this.n - this.m * this.b) * (this.g * this.l - this.k * this.h) +
            (this.e * this.j - this.i * this.f) * (this.c * this.p - this.o * this.d) -
            (this.e * this.n - this.m * this.f) * (this.c * this.l - this.k * this.d) +
            (this.i * this.n - this.m * this.j) * (this.c * this.h - this.g * this.d));
        var inv = new Matrix4();
        // Check for non-zero determinant and ensure it's not NaN
        if (Math.abs(d) >= 0.001 && !isNaN(d)) {
            var invD = 1.0 / d;
            inv.a = invD * (this.f * (this.k * this.p - this.o * this.l) + this.j * (this.o * this.h - this.g * this.p) + this.n * (this.g * this.l - this.k * this.h));
            inv.e = invD * (this.g * (this.i * this.p - this.m * this.l) + this.k * (this.m * this.h - this.e * this.p) + this.o * (this.e * this.l - this.i * this.h));
            inv.i = invD * (this.h * (this.i * this.n - this.m * this.j) + this.l * (this.m * this.f - this.e * this.n) + this.p * (this.e * this.j - this.i * this.f));
            inv.m = invD * (this.e * (this.n * this.k - this.j * this.o) + this.i * (this.f * this.o - this.n * this.g) + this.m * (this.j * this.g - this.f * this.k));
            inv.b = invD * (this.j * (this.c * this.p - this.o * this.d) + this.n * (this.k * this.d - this.c * this.l) + this.b * (this.o * this.l - this.k * this.p));
            inv.f = invD * (this.k * (this.a * this.p - this.m * this.d) + this.o * (this.i * this.d - this.a * this.l) + this.c * (this.m * this.l - this.i * this.p));
            inv.j = invD * (this.l * (this.a * this.n - this.m * this.b) + this.p * (this.i * this.b - this.a * this.j) + this.d * (this.m * this.j - this.i * this.n));
            inv.n = invD * (this.i * (this.n * this.c - this.b * this.o) + this.m * (this.b * this.k - this.j * this.c) + this.a * (this.j * this.o - this.n * this.k));
            inv.c = invD * (this.n * (this.c * this.h - this.g * this.d) + this.b * (this.g * this.p - this.o * this.h) + this.f * (this.o * this.d - this.c * this.p));
            inv.g = invD * (this.o * (this.a * this.h - this.e * this.d) + this.c * (this.e * this.p - this.m * this.h) + this.g * (this.m * this.d - this.a * this.p));
            inv.k = invD * (this.p * (this.a * this.f - this.e * this.b) + this.d * (this.e * this.n - this.m * this.f) + this.h * (this.m * this.b - this.a * this.n));
            inv.o = invD * (this.m * (this.f * this.c - this.b * this.g) + this.a * (this.n * this.g - this.f * this.o) + this.e * (this.b * this.o - this.n * this.c));
            inv.d = invD * (this.b * (this.k * this.h - this.g * this.l) + this.f * (this.c * this.l - this.k * this.d) + this.j * (this.g * this.d - this.c * this.h));
            inv.h = invD * (this.c * (this.i * this.h - this.e * this.l) + this.g * (this.a * this.l - this.i * this.d) + this.k * (this.e * this.d - this.a * this.h));
            inv.l = invD * (this.d * (this.i * this.f - this.e * this.j) + this.h * (this.a * this.j - this.i * this.b) + this.l * (this.e * this.b - this.a * this.f));
            inv.p = invD * (this.a * (this.f * this.k - this.j * this.g) + this.e * (this.j * this.c - this.b * this.k) + this.i * (this.b * this.g - this.f * this.c));
        }
        // else: return identity anyway
        return inv;
    };
    Matrix4.prototype.decompose = function () {
        var _a;
        // This only supports scale (1.0, 1.0, 1.0)
        // but we only use for update old skl, so it's enough
        var translate = new Vector(this.m, this.n, this.o);
        var scale = new Vector(this.p * Math.sqrt(Math.pow(this.a, 2) + Math.pow(this.b, 2) + Math.pow(this.c, 2)), this.p * Math.sqrt(Math.pow(this.e, 2) + Math.pow(this.f, 2) + Math.pow(this.g, 2)), this.p * Math.sqrt(Math.pow(this.i, 2) + Math.pow(this.j, 2) + Math.pow(this.k, 2)));
        // Ensure scale values are never zero or undefined to prevent division by zero
        var safeScaleX = scale.x || 1.0;
        var safeScaleY = scale.y || 1.0;
        var safeScaleZ = ((_a = scale.z) !== null && _a !== void 0 ? _a : 1.0) || 1.0;
        var rMat = new Matrix4(this.a / safeScaleX, this.b / safeScaleY, this.c / safeScaleZ, 0, this.e / safeScaleX, this.f / safeScaleY, this.g / safeScaleZ, 0, this.i / safeScaleX, this.j / safeScaleY, this.k / safeScaleZ, 0, 0, 0, 0, 1);
        var dott = (rMat.b * rMat.g - rMat.c * rMat.f) * rMat.i +
            (rMat.c * rMat.e - rMat.a * rMat.g) * rMat.j +
            (rMat.a * rMat.f - rMat.b * rMat.e) * rMat.k;
        if (dott < 0) {
            scale.x *= -1;
            rMat.a *= -1;
            rMat.b *= -1;
            rMat.c *= -1;
        }
        var trace = rMat.a + rMat.f + rMat.k;
        var rotate;
        if (trace > 0.00000001) {
            var s = Math.sqrt(trace + 1.0);
            var iS = 0.5 / s;
            rotate = new Quaternion((rMat.g - rMat.j) * iS, (rMat.i - rMat.c) * iS, (rMat.b - rMat.e) * iS, s * 0.5);
        }
        else {
            if (rMat.a >= rMat.f && rMat.a >= rMat.k) {
                var s = Math.sqrt(1.0 + rMat.a - rMat.f - rMat.k);
                var iS = 0.5 / s;
                rotate = new Quaternion(0.5 * s, (rMat.b + rMat.e) * iS, (rMat.i + rMat.c) * iS, (rMat.g - rMat.j) * iS);
            }
            else if (rMat.f > rMat.k) {
                var s = Math.sqrt(1.0 + rMat.f - rMat.a - rMat.k);
                var iS = 0.5 / s;
                rotate = new Quaternion((rMat.e + rMat.b) * iS, 0.5 * s, (rMat.j + rMat.g) * iS, (rMat.c - rMat.i) * iS);
            }
            else {
                var s = Math.sqrt(1.0 + rMat.k - rMat.a - rMat.f);
                var iS = 0.5 / s;
                rotate = new Quaternion((rMat.c + rMat.i) * iS, (rMat.j + rMat.g) * iS, 0.5 * s, (rMat.b - rMat.e) * iS);
            }
        }
        return [translate, rotate, scale];
    };
    return Matrix4;
}());
exports.Matrix4 = Matrix4;
var BoundingSphere = /** @class */ (function () {
    function BoundingSphere(point, radius) {
        this.point = point;
        this.radius = radius;
    }
    BoundingSphere.prototype.toString = function () {
        var _a;
        var p = this.point;
        var r = this.radius;
        var z = (_a = p.z) !== null && _a !== void 0 ? _a : 0;
        return "".concat(p.x, ", ").concat(p.y, ", ").concat(z, " ").concat(r);
    };
    BoundingSphere.prototype.toJSON = function () {
        return {
            point: this.point.toJSON(),
            radius: this.radius
        };
    };
    return BoundingSphere;
}());
exports.BoundingSphere = BoundingSphere;
var BoundingBox = /** @class */ (function () {
    function BoundingBox(minVec, maxVec) {
        this.minVec = minVec;
        this.maxVec = maxVec;
    }
    BoundingBox.prototype.toString = function () {
        var _a, _b;
        var min = this.minVec;
        var max = this.maxVec;
        var minZ = (_a = min.z) !== null && _a !== void 0 ? _a : 0;
        var maxZ = (_b = max.z) !== null && _b !== void 0 ? _b : 0;
        return "".concat(min.x, ", ").concat(min.y, ", ").concat(minZ, " ").concat(max.x, ", ").concat(max.y, ", ").concat(maxZ);
    };
    BoundingBox.prototype.toJSON = function () {
        return {
            min: this.minVec.toJSON(),
            max: this.maxVec.toJSON()
        };
    };
    return BoundingBox;
}());
exports.BoundingBox = BoundingBox;
