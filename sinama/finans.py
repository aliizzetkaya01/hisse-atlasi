"""Karar gününde SEC'e verilmiş rakamlardan son 12 ay (TTM). Eksik veri None kalır, sıfır sayılmaz."""
import json,os
from datetime import date
SEC=os.environ.get('SINAMA_SEC','sinama/ham/sec')
D=date.fromisoformat
ET=dict(gelir=['RevenueFromContractWithCustomerExcludingAssessedTax','Revenues','RevenueFromContractWithCustomerIncludingAssessedTax','SalesRevenueNet'],
 faal=['OperatingIncomeLoss','IncomeLossFromContinuingOperationsBeforeIncomeTaxesExtraordinaryItemsNoncontrollingInterest'],
 net=['NetIncomeLoss','ProfitLoss'],cfo=['NetCashProvidedByUsedInOperatingActivities','NetCashProvidedByUsedInOperatingActivitiesContinuingOperations'],
 capex=['PaymentsToAcquirePropertyPlantAndEquipment','PaymentsToAcquireProductiveAssets','PaymentsToAcquireOtherPropertyPlantAndEquipment'],
 sbc=['ShareBasedCompensation','AllocatedShareBasedCompensationExpense'])
class Finans:
    def __init__(s,t):
        s.t=t;s.f=json.load(open(f'{SEC}/{t}.json'))['f'];s.enson=''
    def _bil(s,tag,asof):
        """dönem -> (veriliş, değer); karar gününe kadar verilenlerin en yenisi."""
        o={}
        for x in s.f.get(tag,[]):
            if x['filed']<=asof:
                k=(x.get('start'),x['end'])
                if k not in o or x['filed']>=o[k][0]:o[k]=(x['filed'],x['val'])
        return o
    def _ttm1(s,tag,asof):
        o={k:v for k,v in s._bil(tag,asof).items() if k[0]}
        g=lambda k:(D(k[1])-D(k[0])).days
        yil=[k for k in o if 340<=g(k)<=380]
        if not yil:return None
        y=max(yil,key=lambda k:k[1]);son=(y[1],o[y][1],o[y][0])
        ara=[k for k in o if 0<=(D(k[0])-D(y[1])).days<=10 and 75<=g(k)<=290]
        if ara:
            a=max(ara,key=lambda k:k[1])
            once=[k for k in o if abs((D(a[0])-D(k[0])).days-365)<=10 and abs((D(a[1])-D(k[1])).days-365)<=10]
            if once:
                p=min(once,key=lambda k:abs((D(a[1])-D(k[1])).days-365))
                son=(a[1],o[y][1]+o[a][1]-o[p][1],max(o[a][0],o[y][0],o[p][0]))
        return son
    def ttm(s,ad,asof):
        c=[r for r in (s._ttm1(t,asof) for t in ET[ad]) if r]
        if not c:return None
        r=max(c,key=lambda r:r[0])           # en güncel dönem; eşitlikte listedeki sıra
        if (D(asof)-D(r[0])).days>240:return None
        s.enson=max(s.enson,r[2]);return r
    def pay(s,asof):
        """En son dönemin seyreltilmiş ortalama payı ve veriliş tarihi (bölünme düzeltmesi için)."""
        o={k:v for k,v in s._bil('WeightedAverageNumberOfDilutedSharesOutstanding',asof).items() if k[0]}
        if not o:return None
        e=max(k[1] for k in o)
        if (D(asof)-D(e)).days>240:return None
        k=min((k for k in o if k[1]==e),key=lambda k:(D(k[1])-D(k[0])).days)
        s.enson=max(s.enson,o[k][0]);return o[k][1],o[k][0]
    def an(s,tag,asof,e=None):
        o={k[1]:v for k,v in s._bil(tag,asof).items() if not k[0]}
        if e is None or e not in o:return None
        s.enson=max(s.enson,o[e][0]);return o[e][1]
    def netnakit(s,asof):
        o=[k[1] for t in('CashAndCashEquivalentsAtCarryingValue','CashCashEquivalentsRestrictedCashAndRestrictedCashEquivalents') for k in s._bil(t,asof) if not k[0]]
        if not o:return None
        e=max(o);A=lambda *t:next((v for v in(s.an(x,asof,e) for x in t) if v is not None),None)
        n=A('CashAndCashEquivalentsAtCarryingValue','CashCashEquivalentsRestrictedCashAndRestrictedCashEquivalents')
        kv=A('ShortTermInvestments','MarketableSecuritiesCurrent','AvailableForSaleSecuritiesDebtSecuritiesCurrent');uv=A('MarketableSecuritiesNoncurrent')
        ub=A('LongTermDebtNoncurrent','LongTermDebtAndCapitalLeaseObligations','ConvertibleNotesPayableNoncurrent','ConvertibleDebtNoncurrent')
        kb=A('DebtCurrent','LongTermDebtCurrent','LongTermDebtAndCapitalLeaseObligationsCurrent');ks=None if A('DebtCurrent') is not None else A('ShortTermBorrowings','CommercialPaper')
        borc=[x for x in(ub,kb,ks) if x is not None]
        if ub is None:
            t=A('LongTermDebt')
            if t is not None:borc=[t]+([ks] if ks else [])
        return n+(kv or 0)+(uv or 0)-sum(borc),bool(borc)
    def ozet(s,asof):
        s.enson='';r={k:(v[1]/1e6 if (v:=s.ttm(k,asof)) else None) for k in ET}
        g=s._ttm1x(asof);r['buyume']=g
        p=s.pay(asof);r['pay'],r['pay_tarih']=(p[0]/1e6,p[1]) if p else (None,None)
        n=s.netnakit(asof);r['netnakit'],r['borc_var']=(n[0]/1e6,n[1]) if n else (None,None)
        r['veri_son']=s.enson;return r
    def _ttm1x(s,asof):
        """Yıllık gelir büyümesi: aynı etiketten bugünkü ve bir yıl önceki TTM."""
        b=s.ttm('gelir',asof)
        if not b:return None
        for t in ET['gelir']:
            a=s._ttm1(t,asof)
            if a and a[0]==b[0]:
                o=s._bil(t,asof);e=D(a[0])
                y=[k for k in o if k[0] and 340<=(D(k[1])-D(k[0])).days<=380 and abs((e-D(k[1])).days-365)<=10]
                if y:return a[1]/o[y[0]][1]-1 if o[y[0]][1]>0 else None
                # ara dönem: bir yıl önceki TTM'yi o tarihte bilinen veriden kur
                once=s._ttm1(t,date.fromordinal(D(asof).toordinal()-365).isoformat())
                if once and abs((e-D(once[0])).days-365)<=10 and once[1]>0:return a[1]/once[1]-1
        return None
