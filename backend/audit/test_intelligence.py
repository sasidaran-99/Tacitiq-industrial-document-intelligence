"""Regression assertions for the disposable API, SQL and Neo4j capture."""
import unittest,json
from pathlib import Path


class EvidenceTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.d=json.loads((Path(__file__).resolve().parents[1]/'target/core-final/scenario.json').read_text())

    def test_ocr(self):
        rows=self.d['evidence'].splitlines()
        self.assertEqual(len(rows),3)
        for name in ('inspection.png','scan.pdf'):
            row=next(x for x in rows if x.startswith(name+'|'))
            _,page,method,confidence,text,dims=row.split('|')
            self.assertEqual((page,method,dims),('1','ocr','768'))
            self.assertTrue(0<float(confidence)<=1)
            self.assertEqual(''.join(text.split()),''.join(
                'Inspection report Pump P-897 Model: Delta 920 Component: Bearing Fault code: F42 Symptom: Elevated vibration Procedure: Check the inspection record ZETA-81'.split()))

    def test_semantic(self):
        hit=self.d['semantic'][0]
        self.assertEqual(hit['documentId'],self.d['manual.pdf']['id'])
        self.assertEqual(hit['method'],'vector')
        self.assertEqual(hit['lexical'],0)
        self.assertIn('Temperature limit: 80 C',hit['content'])
        self.assertEqual(self.d['failureChecks']['noHit'],[])

    def test_recovery(self):
        self.assertEqual(self.d['runSQL'],self.d['verifySQL'])
        self.assertEqual(self.d['verifySQL'],'3|3|3')
        self.assertEqual(self.d['runGraph'],self.d['verifyGraph'])
        facts=self.d['verifyGraph'].splitlines()[1:]
        self.assertEqual(len(facts),len(set(facts)))
        self.assertTrue(self.d['restored'])
        self.assertTrue(self.d['graphOutage']['graphUnavailable'] and self.d['graphOutage']['retrieved'])

    def test_security(self):
        self.assertIn(self.d['unauthorized'],(401,403))
        self.assertEqual(self.d['accessChecks'],dict(sensor=403,limits=403,reindex=403,investigationIsolated=True))

    def test_condition(self):
        self.assertEqual(self.d['normal'],['NORMAL',1])
        self.assertEqual(self.d['warning'],['WARNING',0.85])
        self.assertEqual(self.d['sustained'],'CRITICAL')
        self.assertEqual(self.d['abnormal']['score'],0)
        self.assertEqual(self.d['failureChecks']['stale'],'STALE')
        self.assertEqual(self.d['failureChecks']['missing'],'MISSING')
        self.assertEqual(sum(self.d['concurrent']),1)
        self.assertEqual(self.d['conflict'],409)
        self.assertEqual(len(self.d['abnormal']['alerts']),3)
        self.assertTrue(any(r['acknowledged_by'] for r in self.d['runAlerts']))

    def test_investigation(self):
        answer=self.d['investigation']
        self.assertEqual(answer['mode'],'offline')
        for token in ['No confirmed cause','F42','ZETA-81','page 1','86.0',self.d['abnormal']['latest']['id'],
                      self.d['manual.pdf']['id'],self.d['scan.pdf']['id']]:
            self.assertIn(token,answer['response'])
        self.assertIn('Insufficient evidence',self.d['unknown']['response'])

if __name__=='__main__':
    unittest.main(verbosity=2)
