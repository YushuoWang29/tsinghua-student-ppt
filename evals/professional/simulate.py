"""Reproducible teaching simulation. All distances in metres unless labeled cm."""
import json
import math
import random
import statistics
from pathlib import Path

SEED = 20261211
TRUTH = 2.0
N = 9
REPEATS = 5000
PROBS = [0, .05, .10, .15, .20, .25, .30, .35, .40]

def estimate(x):
    y = sorted(x)
    return {'mean':statistics.mean(x), 'median':statistics.median(x), 'trimmed':statistics.mean(y[2:-2])}

def summarize(errors):
    a = sorted(abs(e) for e in errors)
    return {'rmse_cm':100*math.sqrt(statistics.mean(e*e for e in errors)),
            'bias_cm':100*statistics.mean(errors),
            'p95_abs_cm':100*a[math.ceil(.95*len(a))-1],
            'over_5cm_pct':100*sum(abs(e)>.05 for e in errors)/len(errors)}

def run():
    rng=random.Random(SEED)
    # Shared draws give every estimator exactly the same observation sets.
    draws=[[(rng.gauss(0,.02),rng.random(),rng.uniform(.30,.60)) for _ in range(N)] for _ in range(REPEATS)]
    scenarios=[]
    for p in PROBS:
        errors={m:[] for m in ('mean','median','trimmed')}
        count=0
        for window in draws:
            readings=[TRUTH+noise+(shift if u<p else 0) for noise,u,shift in window]
            count+=sum(u<p for noise,u,shift in window)
            for m,v in estimate(readings).items(): errors[m].append(v-TRUTH)
        scenarios.append({'outlier_probability':p,'actual_outlier_fraction':count/(N*REPEATS),
                          'metrics':{m:summarize(v) for m,v in errors.items()}})
    shared_bias={m:[] for m in ('mean','median','trimmed')}
    for window in draws:
        for m,v in estimate([TRUTH+.05+noise for noise,u,shift in window]).items(): shared_bias[m].append(v-TRUTH)
    example=[1.98,2.01,2.00,1.99,2.03,1.97,2.02,2.45,2.55]
    out={'kind':'numerical simulation; not hardware measurement','seed':SEED,'truth_m':TRUTH,'window_size':N,
         'repeats_per_scenario':REPEATS,'noise_sd_m':.02,'outlier_shift_m':[.30,.60],
         'assumptions':['static target','independent Gaussian noise','independent positive outlier contamination','identical noise model across observations'],
         'methods':{'mean':'arithmetic mean of all 9','median':'5th order statistic','trimmed':'sort, discard 2 smallest and 2 largest, mean of central 5'},
         'scenarios':scenarios,
         'shared_bias_test':{'outlier_probability':0,'shared_bias_m':.05,'metrics':{m:summarize(v) for m,v in shared_bias.items()}},
         'illustrative_window':{'values_m':example,'estimates_m':estimate(example),'note':'hand-constructed explanatory example, separate from Monte Carlo results'}}
    file=Path(__file__).with_name('results.json');file.write_text(json.dumps(out,ensure_ascii=False,indent=2),encoding='utf-8')
    # Meaningful numerical invariants, not a test of generated wording.
    assert all(abs(estimate([TRUTH]*N)[m]-TRUTH)<1e-12 for m in estimate(example))
    assert all(abs((estimate([x+.05 for x in example])[m]-estimate(example)[m])-.05)<1e-12 for m in estimate(example))
    print(json.dumps(out,ensure_ascii=False,indent=2))

if __name__=='__main__': run()
