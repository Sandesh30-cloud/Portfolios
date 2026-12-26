"""Regenerate motion fields and frame timestamps from the six WebP sequences.

Run offline with Python, NumPy and OpenCV 4.13. The web app reads only the
generated data and does no feature tracking in the browser.
"""
import gzip
import json
import struct
from pathlib import Path

import cv2 as cv
import numpy as np


ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / "public/motion"
GRIDS = {
    "crossing": (112, 64), "steps": (112, 64), "flight": (96, 56),
    "clouds": (80, 46), "radio": (80, 46), "sand": (64, 36),
}
SIZE = (560, 322)
XY = np.indices(SIZE[::-1], dtype=np.float32)[::-1].transpose(1, 2, 0).copy()
GAMMA = np.uint8(255 * (np.arange(256) / 255) ** .65)


def frames(name):
    data = (ASSETS / (name + ".bin")).read_bytes()
    offset = 0
    while offset < len(data):
        length = struct.unpack_from("<I", data, offset + 4)[0] + 8
        image = np.frombuffer(data, np.uint8, length, offset)
        gray = cv.imdecode(image, cv.IMREAD_GRAYSCALE)
        yield cv.resize(gray, (512, 294), interpolation=cv.INTER_AREA), cv.LUT(
            cv.resize(gray, SIZE, interpolation=cv.INTER_AREA), GAMMA
        )
        offset += length


def cadence(a, b, flow, previous):
    # Compare sparse tracks against the dense estimate. Low round-trip
    # accuracy or a direction change can indicate a cut or an occlusion.
    points = cv.goodFeaturesToTrack(a, 450, .0001, 5)
    fraction = speed = 0
    if points is not None:
        opts = dict(winSize=(15, 15), maxLevel=4)
        end, ok, _ = cv.calcOpticalFlowPyrLK(a, b, points, None, **opts)
        back, valid, _ = cv.calcOpticalFlowPyrLK(b, a, end, None, **opts)
        good = (ok & valid).ravel().astype(bool)
        good &= np.linalg.norm((back - points).reshape(-1, 2), axis=1) < 2
        fraction = good.mean()
        if good.any():
            speed = np.percentile(np.linalg.norm((end - points)[good, 0], axis=1), 90)
    norm = np.linalg.norm(flow)
    similarity = 1 if previous is None else (
        (previous * flow).sum() / (np.linalg.norm(previous) * norm + 1e-8)
    )
    return (cv.absdiff(a, b).mean(), norm / np.sqrt(a.size),
            np.percentile(np.linalg.norm(flow, axis=2), 95), speed, fraction, similarity)


def smooth(values):
    kernel = np.exp(-.5 * (np.arange(-7, 8) / 2.2) ** 2)
    return np.convolve(np.pad(values, 7, "edge"), kernel / kernel.sum(), "valid")


def timestamps(name, measurements):
    change, rms, dense, sparse, valid, similarity = np.round(measurements, 2).T
    alignment = np.maximum(similarity, np.r_[similarity[1:], 0])
    confidence = np.clip((alignment - .48) / .39, 0, 1) * np.clip((valid - .03) / .45, 0, 1)
    # Dust makes individual points unreliable. The continuous walk on the
    # ribbon has stable geometry, even when the camera changes direction.
    if name == "steps":
        confidence[:59] *= .52
    if name == "crossing":
        confidence[27:111] = 1
    speed = (dense + .22) ** .55 * (sparse + .22) ** .27 * (rms + .2) ** .18
    ratio = (speed / smooth(speed)) ** .96
    pixels = (change + .25) / smooth(change + .25)
    span = np.clip(1 + (ratio - 1) * confidence + (pixels - 1) * (1 - confidence) * .75, .45, 2.1)
    span = np.clip(span / smooth(smooth(span)), .44, 2.2)
    time = np.r_[0, span.cumsum()]
    return np.round(65535 * time / time[-1]).astype(int).tolist()


def displacement(a, b, estimator, grid, name):
    forward = estimator.calc(a, b, None)
    reverse = estimator.calc(b, a, None)

    def residual(source, dest, flow):
        predicted = cv.remap(dest, XY + flow, None, cv.INTER_LINEAR, borderMode=cv.BORDER_REPLICATE)
        return cv.absdiff(predicted, source).mean()

    error = .5 * (residual(a, b, forward) + residual(b, a, reverse))
    ratio = error / (cv.absdiff(a, b).mean() + .001)
    distance = np.percentile(np.max(np.abs(forward), axis=2), 95)
    # Keep a normal dissolve on cuts and very fast or ambiguous motion.
    if (error > 14 or ratio > .75 or (ratio > .55 and distance > 25)
            or (name == "flight" and distance > 55)):
        return 0, bytes([128]) * (grid[0] * grid[1] * 4)
    field = np.concatenate((forward, reverse), 2)
    coarse = cv.resize(field, (192, 110), interpolation=cv.INTER_AREA)
    field = cv.resize(coarse.astype(np.float16).astype(np.float32), grid, interpolation=cv.INTER_AREA)
    unit = round(256 * max(.335, np.percentile(abs(field), 99.84) / 118))
    packed = np.rint(field * (256 / unit)).clip(-127, 127) + 128
    return unit, packed.astype(np.uint8).tobytes()


def analyze(name, grid):
    estimator = cv.DISOpticalFlow_create(cv.DISOPTICAL_FLOW_PRESET_MEDIUM)
    estimator.setFinestScale(0)
    estimator.setPatchStride(3)
    estimator.setVariationalRefinementIterations(5)
    estimator.setGradientDescentIterations(24)
    estimator.setUseSpatialPropagation(True)
    tracker = cv.DISOpticalFlow_create(cv.DISOPTICAL_FLOW_PRESET_MEDIUM)
    stream = frames(name)
    small, full = next(stream)
    previous = None
    measurements, units, samples = [], [], bytearray()
    for next_small, next_full in stream:
        motion = tracker.calc(small, next_small, None)
        measurements.append(cadence(small, next_small, motion, previous))
        previous = motion
        unit, packed = displacement(full, next_full, estimator, grid, name)
        units.append(unit)
        samples.extend(packed)
        small, full = next_small, next_full
    header = struct.pack("<HHH", *grid, len(units)) + np.array(units, dtype="<u2").tobytes()
    (ASSETS / (name + ".flow")).write_bytes(gzip.compress(header + samples, 6, mtime=0))
    return timestamps(name, measurements)


if __name__ == "__main__":
    cv.setNumThreads(5)
    timing = {name: analyze(name, grid) for name, grid in GRIDS.items()}
    (ROOT / "src/components/frameTimes.json").write_text(json.dumps(timing, separators=(",", ":")) + "\n")
