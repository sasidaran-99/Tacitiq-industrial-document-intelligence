"""Run from backend with AUDIT_LAB=final against the disposable lab only."""
import runpy,sys,os,time,json,re,requests
from pathlib import Path
from datetime import datetime,timezone,timedelta
from concurrent.futures import ThreadPoolExecutor
from reportlab.pdfgen.canvas import Canvas

assert os.environ['AUDIT_LAB']=='final'
phase=sys.argv[1]
sys.argv=['lab.py','helpers']
ctx=runpy.run_path('audit/lab.py')
sql,graph,out=map(ctx.get,('sql','graph','work'))
url=ctx['url']+'/api/'
s=requests.Session()
def call(path,data=None,method=None,expected=None,**kw):
    r=s.request(method or ('POST' if data!=None or kw else 'GET'),url+path,json=data,timeout=100,**kw)
    if expected:
        assert r.status_code in expected,(path,r.status_code)
        return r.status_code
    assert r.ok,(path,r.status_code,r.text[:160] if 'auth' not in path else '')
    return r.json() if r.content else None

auth = {k: os.environ["TACITIQ_TEST_"+k.upper()] for k in ("email","password")}
s.headers['Authorization']='Bearer '+call('auth/login',auth)['accessToken']
file=out/'scenario.json'
res=json.loads(file.read_text(encoding='utf8')) if file.exists() else {}
def save(k,v):
    res[k]=v
    file.write_text(json.dumps(res,indent=2),encoding='utf8')
    print(k,str(v)[:230],flush=True)

tag='P-897'
if phase=='index':
    runpy.run_path('audit/scan.py')
    manual=out/'manual.pdf'
    c=Canvas(str(manual),invariant=1)
    for i,line in enumerate(['Pump P-897 equipment manual','Manufacturer: North Works','Model: Delta 920','Temperature limit: 80 C','Capacity: 139 L/min','Pressure limit: 9 bar','Maintenance interval: 60 days']):
        c.drawString(45,760-i*23,line)
    c.save()
    for name in ['manual.pdf','scan.pdf','inspection.png']:
        b=(out/name).read_bytes()
        def upload():
            return call('documents/upload',files={'file':(name,b),'docType':(None,'MANUAL' if name==manual.name else 'OTHER')})['id']
        did=upload()
        if name=='scan.pdf' and name in res:
            call('documents/'+did+'/reindex',{},'POST')
        for _ in range(150):
            d=call('documents/'+did)
            if d['embeddingStatus'] in ['FAILED','DONE']:break
            time.sleep(1)
        save(name,dict(id=did,status=d['embeddingStatus'],details=call('documents/'+did+'/processing')))
        assert d['embeddingStatus']=='DONE' and upload()==did
        assert Path(sql("select storage_path from documents where id='%s'"%did)).read_bytes()==b
    save('evidence',sql("select d.title,c.page_number,c.extraction,c.confidence,c.content,vector_dims(c.embedding) from document_chunks c join documents d on d.id=c.document_id where d.extracted_tags like '%P-897%' order by d.title"))
    assert res['evidence'].count('ZETA-81')==2 and res['evidence'].count('384')+res['evidence'].count('768')>=3
    hits=call('search',dict(query='maximum operating heat',assetTag=tag))
    save('semantic',hits)
    assert hits[0]['documentId']==res['manual.pdf']['id'] and hits[0]['method']=='vector'
    assert not call('search',dict(query='maximum operating heat',assetTag='P-898'))
    sys.exit()
asset=next((x for x in call('assets') if x['tagNumber']==tag),None)
if asset is None and phase=='run':
    asset=call('assets',dict(tagNumber=tag,assetType='Pump',criticality='HIGH',installationDate='2025-01-01',plantArea='Audit',oemModel='Delta 920',healthScore=.96))
assert asset
aid=asset['id']
p='assets/'+aid+'/'
if phase=='run':
    save('asset',aid)
    limits={k:dict(unit=u,warning=w,critical=c,lower=w>c,component=part) for k,u,w,c,part in [('temperature','C',70,80,'Bearing'),('vibration','mm/s',4,7,'Bearing'),('flow','m3/h',100,70,'Impeller')]}
    save('before',call(p+'limits',limits,'PUT')['status'])
    now=datetime.now(timezone.utc)
    def sample(seconds,t=52,v=2,f=180):
        return dict(timestamp=(now+timedelta(seconds=seconds)).isoformat(),source='LAB',sourceId='bench-1',values=dict(temperature=t,vibration=v,flow=f,rpm=1480,voltage=220,current=4,power=0.8,pressure=6),units=dict(temperature='C',vibration='mm/s',flow='m3/h',rpm='rpm',voltage='V',current='A',power='kW',pressure='bar'))
    def post(x):return call(p+'telemetry',x)
    save('unauthorized',requests.post(url+p+'telemetry',json=sample(0),timeout=10).status_code)
    assert res['unauthorized'] in (401,403)
    save('invalid',call(p+'telemetry',{**sample(0),'units':{}},expected=[400,422]))
    previous=call(p+'history?points=1')
    stale=post(sample(-2000))['condition']
    if previous:
        assert stale['latest']['id']==previous[0]['id']
        save('olderReading','ignored for current state')
    else:
        save('stale',stale['status'])
        assert stale['status']=='STALE'
    for key,x,expected in [('normal',sample(-7),'NORMAL'),('warning',sample(-6,74),'WARNING')]:
        a=post(x)['condition']
        save(key,[a['status'],a['score']])
        assert a['status']==expected
    save('sustained',call(p+'telemetry/batch',[sample(-4,73),sample(-5,73)])['condition']['status'])
    assert res['sustained']=='CRITICAL'
    assert not post(sample(-3))['condition']['alerts']
    x=sample(0,86,9,58)
    with ThreadPoolExecutor(4) as pool:
        save('concurrent',[a['accepted'] for a in pool.map(post,[x]*4)])
    assert sum(res['concurrent'])==1
    save('conflict',call(p+'telemetry',sample(0),expected=[409]))
    state=post(sample(-2))['condition']
    save('abnormal',state)
    assert state['status']=='CRITICAL' and len(state['alerts'])==3
    call(p+'alerts/'+state['alerts'][0]['id']+'/acknowledge',{},'POST')
    save('provider',call('agents/provider'))
    save('investigation',call('agents/chat',dict(query='Investigate elevated vibration and temperature for P-897. What inspection procedure applies?')))
    save('unknown',call('agents/chat',dict(query='What is the serial number of P-897?')))
    assert 'Insufficient evidence' in res['unknown']['response']
    assert res['investigation']['mode']=='offline'
    assert all(value in res['investigation']['response'] for value in ['F42','ZETA-81','page 1','86.0',state['latest']['id']])
    save('stored',next(row['id'] for row in call('agents/investigations') if row['answer']==res['investigation']['response']))
if phase in ['run','verify']:
    assert aid==res['asset']
    assert any(i['id']==res['stored'] for i in call('agents/investigations'))
    assert any(i['id']==res['abnormal']['latest']['id'] for i in call(p+'history'))
    save(phase+'SQL',sql("select count(distinct d.id),count(c.embedding),count(a.asset_id) from documents d join document_chunks c on d.id=c.document_id left join document_related_assets a on a.document_id=d.id and a.asset_id='%s' where d.extracted_tags like '%%P-897%%'"%aid))
    save(phase+'Graph',graph("MATCH (d:Document)-[:ASSERTS]->(e:Evidence)-[:OBSERVED_IN]->(:Asset {tagNumber:'P-897'}) RETURN d.title,e.field,e.value ORDER BY d.title,e.field"))
    assert res[phase+'SQL']=='3|3|3' and 'F42' in res[phase+'Graph']
    assert 'ZETA-81' in res['investigation']['response']
    assert call('search',dict(query='maximum operating heat',assetTag=tag))[0]['documentId']==res['manual.pdf']['id']
    save(phase+'Alerts',call(p+'condition')['alerts'])
    assert len(res[phase+'Alerts'])==3

if phase=='failures':
    from PIL import Image
    from io import BytesIO
    import uuid
    result={}
    result['missing']=call(p+'condition?source=SIMULATED')['status']
    assert result['missing']=='MISSING'
    now=datetime.now(timezone.utc)
    def sim(seconds,values):
        return call(p+'telemetry',dict(source='SIMULATED',sourceId='test-generator',timestamp=(now+timedelta(seconds=seconds)).isoformat(),values=values,units={'temperature':'C'}))
    stale=sim(-3600,dict(temperature=81))
    result['stale']=call(p+'condition?source=SIMULATED')['status']
    assert result['stale']=='STALE'
    assert call(p+'condition')['latest']['source']=='LAB'
    result['unknown']=call('assets/'+str(uuid.uuid4())+'/condition',expected=[404])
    result['unknownQuestion']=call('agents/chat',dict(query='Which inspection covers P-799?'))['response'][:100]
    for name,data in [('unsupported.exe',b'MZ\x00\x00'),('broken.pdf',b'%PDF-1.4\nbroken'),('blank.png',None)]:
        if data is None:
            buf=BytesIO()
            Image.new('RGB',(640,240),'white').save(buf,'PNG')
            data=buf.getvalue()
        r=s.post(url+'documents/upload',data={'docType':'OTHER'},files={'file':(name,data)},timeout=30)
        result[name]=r.status_code
        if r.ok:
            for _ in range(120):
                d=call('documents/'+r.json()['id']+'/processing')
                if d['embedding_status'] in ['FAILED','DONE']:break
                time.sleep(1)
            assert d['embedding_status']=='FAILED' and d['failure_reason'],(name,d)
            result[name]=d['failure_reason']
        else:
            assert r.status_code in [400,415,422] and name!='blank.png'
    result['manualFilter']=[x['title'] for x in call('search',dict(assetTag=tag,query='capacity',docType='MANUAL'))]
    assert result['manualFilter']==['manual.pdf']
    result['noHit']=call('search',dict(assetTag=tag,query='renaissance harpsichord concertos'))
    assert not result['noHit']
    result['cascade']=sql("BEGIN; DELETE FROM documents WHERE id='%s'; SELECT count(*) FROM document_chunks WHERE document_id='%s'; ROLLBACK;"%(res['manual.pdf']['id'],res['manual.pdf']['id']))
    assert '\n0\n' in result['cascade']
    save('failureChecks',result)
if phase=='outage':
    status=call(p+'condition')
    reply=call('agents/chat',dict(query='Inspect P-897 vibration and temperature'))
    save('graphOutage',dict(status=status['status'],graphUnavailable='Unavailable' in reply['response'],retrieved='page 1' in reply['response']))
    assert res['graphOutage']['graphUnavailable'] and res['graphOutage']['retrieved']
if phase=='verify':
    save('projectedAlerts',graph("MATCH (n:ConditionAlert)-[:OBSERVED_IN]->(:Asset {tagNumber:'P-897'}) WHERE n.resolved IS NULL RETURN n.id,n.severity,n.metric ORDER BY n.metric"))
    assert all(row['id'] in res['projectedAlerts'] for row in res['verifyAlerts'])
    assert any('F42' in x['data'].get('label','') for x in call('graph/nodes')['elements'])
    assert any(row['answer']==res['investigation']['response'] for row in call('agents/investigations'))
    assert sql("select count(*) from condition_alerts where sample_id='%s'"%res['abnormal']['latest']['id'])=='3'
    for key in ['manual.pdf','inspection.png','scan.pdf']:
        import hashlib
        did=res[key]['id']
        assert call('documents/'+did)['embeddingStatus']=='DONE'
        assert hashlib.sha256(Path(sql("select storage_path from documents where id='%s'"%did)).read_bytes()).hexdigest()==res[key]['details']['content_hash']
    save('restored','Verified source, investigation, telemetry and alerts')

if phase=='access':
    sql("INSERT INTO users(email,password_hash,role) SELECT 'lab-reader@example.invalid',password_hash,'MAINTENANCE_ENGINEER' FROM users WHERE role='ADMIN' LIMIT 1 ON CONFLICT DO NOTHING")
    reader=call('auth/login',{**auth,'email':'lab-reader@example.invalid'})
    s.headers['Authorization']='Bearer '+reader['accessToken']
    fake=dict(timestamp=datetime.now(timezone.utc).isoformat(),source='SENSOR',sourceId='test',values={'rpm':55},units={'rpm':'rpm'})
    access=dict(sensor=call(p+'telemetry',fake,expected=[403]),limits=call(p+'limits',res['abnormal']['thresholds'],'PUT',expected=[403]),reindex=call('documents/'+res['manual.pdf']['id']+'/reindex',{},expected=[403]))
    assert not any(row['id']==res['stored'] for row in call('agents/investigations'))
    access['investigationIsolated']=True
    save('accessChecks',access)
