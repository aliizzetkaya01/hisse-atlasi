"""SEC companyfacts -> yalnız gereken etiketler. CIK'ler entityName ile doğrulanır."""
import json,urllib.request,time,os
SEC=os.environ.get('SINAMA_SEC','sinama/ham/sec');os.makedirs(SEC,exist_ok=True)
from concurrent.futures import ThreadPoolExecutor
CIK=dict(AAPL=320193,ADBE=796343,ADI=6281,ADP=8670,AMAT=6951,AMD=2488,AMZN=1018724,APP=1751008,AVGO=1730168,BKNG=1075531,CDNS=813672,CMCSA=1166691,COST=909832,CSCO=858877,FTNT=1262039,GILD=882095,GOOGL=1652044,INTC=50863,INTU=896878,ISRG=1035267,KLAC=319201,LRCX=707549,LSCC=855658,MCHP=827054,MCD=63908,MDLZ=1103982,MELI=1099590,META=1326801,MPWR=1280452,MRVL=1835632,MSFT=789019,MU=723125,NFLX=1065280,NVDA=1045810,NXPI=1413447,ON=1097864,PANW=1327567,PEP=77476,PI=1114995,PLAB=810136,POWI=833640,PYPL=1633917,QCOM=804328,QRVO=1604778,RMBS=917273,SBUX=829224,SMCI=1375365,SNPS=883241,SWKS=4127,SYNA=817720,TER=97210,TSLA=1318605,TXN=97476,VECO=103145,VST=1692819,ENTG=1101302,MKSI=1049502,SMTC=88941,CRUS=772406,DIOD=29002,LFUS=889331,FORM=1039399,COHU=21535,ACLS=1113232,KLIC=56978,AMKR=1047127,LITE=1633978,AEIS=927003,ICHR=1652535,UCTT=1275014,IPGP=1111928,OLED=1005284,AMBA=1280263,AOSL=1387467,CEVA=1173489,PDFS=1120914,MTSI=1493594,VICR=751978,NVEC=724910,SITM=1451809,AAOI=1158114,ALGM=866291,CRDO=1807794,MXL=1288469,
JNJ=200406,PG=80424,KO=21344,WMT=104169,HD=354950,NKE=320187,CAT=18230,MMM=66740,HON=773840,UNH=731766,MRK=310158,CVX=93410,DIS=1744489,VZ=732712,IBM=51143,DOW=1751788,CRM=1108524,AMGN=318154,BA=12927,WBA=1618921,
ASML=937966,GFS=1709048,ARM=1973239,CLMT=2013745,CHKP=1015922,LAES=1951222,NVMI=1109345,CAMT=1109138,TSEM=928876,SIMO=1329394,HIMX=1342338,ALAB=1736297,INDI=1841925,NVTS=1821769,MRAM=1438423,AXTI=1051627,ACMR=1680062,IMOS=1123134,AEHR=1040470,SNDK=2023554,AIP=1667011,MBLY=1910139,PENG=1616533,ASYS=720500,GSIT=1126741,QUIK=882508,ATOM=1420520,LWLG=1325964,POET=1437424,KOPN=771266,LASR=1124796,QUBT=1758009,RGTI=1838359,ALMU=1828805,AEVA=1789029,MVIS=65770,INVZ=1835654,QSI=1816431)
TAG='''RevenueFromContractWithCustomerExcludingAssessedTax Revenues SalesRevenueNet RevenueFromContractWithCustomerIncludingAssessedTax OperatingIncomeLoss NetIncomeLoss NetIncomeLossAvailableToCommonStockholdersBasic ProfitLoss NetCashProvidedByUsedInOperatingActivities NetCashProvidedByUsedInOperatingActivitiesContinuingOperations PaymentsToAcquirePropertyPlantAndEquipment PaymentsToAcquireProductiveAssets PaymentsToAcquireOtherPropertyPlantAndEquipment ShareBasedCompensation AllocatedShareBasedCompensationExpense WeightedAverageNumberOfDilutedSharesOutstanding IncomeLossFromContinuingOperationsBeforeIncomeTaxesExtraordinaryItemsNoncontrollingInterest CashAndCashEquivalentsAtCarryingValue CashCashEquivalentsRestrictedCashAndRestrictedCashEquivalents ShortTermInvestments MarketableSecuritiesCurrent AvailableForSaleSecuritiesDebtSecuritiesCurrent MarketableSecuritiesNoncurrent LongTermDebt LongTermDebtNoncurrent LongTermDebtCurrent DebtCurrent ShortTermBorrowings CommercialPaper LongTermDebtAndCapitalLeaseObligations LongTermDebtAndCapitalLeaseObligationsCurrent ConvertibleNotesPayableNoncurrent ConvertibleDebtNoncurrent'''.split()
def al(t):
    f=f'{SEC}/{t}.json'
    if os.path.exists(f):return t,json.load(open(f))['ad']
    for k in range(3):
        try:
            r=urllib.request.urlopen(urllib.request.Request('https://data.sec.gov/api/xbrl/companyfacts/CIK%010d.json'%CIK[t],headers={'User-Agent':'research-audit'}),timeout=60);d=json.load(r);break
        except Exception as e:
            if k==2:return t,'HATA '+repr(e)
            time.sleep(1+k)
    g=d['facts'].get('us-gaap',{});o={}
    for a in TAG:
        if a in g:
            o[a]=[{k:x[k] for k in('start','end','val','filed') if k in x} for u,v in g[a]['units'].items() if u in('USD','EUR','shares') for x in v if x['end']>='2016-12']
    json.dump(dict(ad=d['entityName'],f=o),open(f,'w'));return t,d['entityName']
if __name__=='__main__':
    with ThreadPoolExecutor(5) as e:
        for t,a in e.map(al,CIK):print(t+'='+a,end=' | ')
