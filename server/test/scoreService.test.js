import test from "node:test";
import assert from "node:assert/strict";
import {formatOvers,bucketFor,scorePrediction} from "../src/services/scoreService.js";
test("legal balls format as cricket overs",()=>{assert.equal(formatOvers(7),"1.1");assert.equal(formatOvers(20),"3.2");});
test("run buckets",()=>{assert.equal(bucketFor(5),"0-5");assert.equal(bucketFor(8),"6-10");assert.equal(bucketFor(12),"11+");});
test("prediction points",()=>{assert.equal(scorePrediction("6-10","6-10"),10);assert.equal(scorePrediction("0-5","6-10"),3);assert.equal(scorePrediction("0-5","11+"),0);});
