"""Deterministic two-node thermal model; no hardware measurement or fitted physical claim."""
import csv
import json
from pathlib import Path

ROOT=Path(__file__).resolve().parent
PARAMS={'heater_capacity_J_K':40,'plate_capacity_J_K':100,'conductance_W_K':3,'heater_loss_W_K':.15,'plate_loss_W_K':.3,'sensor_tau_s':8,'power_max_W':80,'ambient_C':25,'target_C':60,'dt_s':.2,'duration_s':720,'Kp':6,'Ki':.08}
METHODS=['开关控制','普通PI','抗饱和PI']

def run(method,**override):
    p=PARAMS|override;dt=p['dt_s'];th=tp=tm=p['ambient_C'];integ=0.;on=True;rows=[]
    for step in range(round(p['duration_s']/dt)+1):
        t=step*dt;ambient=p['ambient_C']-(10 if t>=360 and p.get('disturbance',False) else 0)
        error=p['target_C']-tm
        if method=='开关控制':
            if tm<p['target_C']-.25:on=True
            elif tm>p['target_C']+.25:on=False
            power=p['power_max_W'] if on else 0
        else:
            candidate=integ+error*dt;raw=p['Kp']*error+p['Ki']*candidate
            blocked=(raw>p['power_max_W'] and error>0) or (raw<0 and error<0)
            if method!='抗饱和PI' or not blocked:integ=candidate
            power=max(0,min(p['power_max_W'],p['Kp']*error+p['Ki']*integ))
        rows.append({'t_s':round(t,4),'plate_C':tp,'heater_C':th,'sensor_C':tm,'power_W':power,'integral_Ks':integ,'ambient_C':ambient})
        flow=p['conductance_W_K']*(th-tp)
        nh=th+dt*(power-flow-p['heater_loss_W_K']*(th-ambient))/p['heater_capacity_J_K']
        np=tp+dt*(flow-p['plate_loss_W_K']*(tp-ambient))/p['plate_capacity_J_K']
        nm=tm+dt*(tp-tm)/p['sensor_tau_s'];th,tp,tm=nh,np,nm
    before=[r for r in rows if r['t_s']<360]
    late=[r for r in rows if 240<=r['t_s']<360]
    last_outside=max((r['t_s'] for r in before if abs(r['plate_C']-p['target_C'])>1),default=-dt)
    settle=last_outside+dt
    metrics={'overshoot_C':max(0,max(r['plate_C'] for r in before)-p['target_C']),
      'settling_s':None if settle>=359 else settle,'late_rmse_C':(sum((r['plate_C']-p['target_C'])**2 for r in late)/len(late))**.5,
      'energy_Wh':sum(r['power_W']*dt/3600 for r in before),'final_C':rows[-1]['plate_C']}
    return rows,metrics

def main():
    ROOT.mkdir(parents=True,exist_ok=True);summary={'status':'deterministic numerical simulation, not hardware measurements','parameters':PARAMS,'methods':{},'disturbance':{},'sensitivity':[]}
    for method in METHODS:
        rows,metrics=run(method);summary['methods'][method]={'metrics':metrics,'trace':rows[::25]}
        with (ROOT/f'trace-{METHODS.index(method)+1}.csv').open('w',newline='',encoding='utf8') as f:
            writer=csv.DictWriter(f,fieldnames=rows[0].keys());writer.writeheader();writer.writerows(rows)
        pert,m=run(method,disturbance=True);summary['disturbance'][method]={'metrics':m,'trace':pert[::25]}
    for k in [2,3,4]:
        for tau in [2,8,16]:
            _,m=run('抗饱和PI',conductance_W_K=k,sensor_tau_s=tau);summary['sensitivity'].append({'conductance_W_K':k,'sensor_tau_s':tau,**m})
    rows,m=run('抗饱和PI',target_C=80,power_max_W=20,duration_s=1800)
    effective_loss=PARAMS['plate_loss_W_K']+PARAMS['heater_loss_W_K']*(1+PARAMS['plate_loss_W_K']/PARAMS['conductance_W_K'])
    summary['power_limit']={'target_C':80,'power_max_W':20,'equilibrium_C':25+20/effective_loss,'required_power_W':55*effective_loss,'metrics':m,'trace':rows[::50]}
    summary['metric_definitions']={'overshoot':'max(plate-target,0), 0<=t<360 s','settling':'last exit from target±1C before 360s, plus dt; null if not settled','late_rmse':'plate-target over 240<=t<360s','energy':'sum power*dt/3600 for 0<=t<360s','disturbance':'ambient steps from25C to15C at360s; no other parameter changed'}
    (ROOT/'results.json').write_text(json.dumps(summary,ensure_ascii=False,indent=2),encoding='utf8')
    print(json.dumps({k:v['metrics'] for k,v in summary['methods'].items()},ensure_ascii=False,indent=2))

if __name__=='__main__':
    import sys
    if hasattr(sys.stdout,'reconfigure'):sys.stdout.reconfigure(encoding='utf8')
    main()
