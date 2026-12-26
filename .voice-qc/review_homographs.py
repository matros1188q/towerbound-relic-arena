import json,re
from pathlib import Path
w=Path(__file__).resolve().parent
h=json.loads((w/'homographs.json').read_text())
# Review based on exact plot context, not isolated dictionary frequency.
# Uncertain/allowed pronunciation variants excluded to avoid false repairs.
default='''бог+ов бо+ю был+а б+ыстро в+оле вр+емени вр+еменной в+ырезала гер+ой глаз+а гот+ов гр+ани догов+ор догов+оре догов+ором догов+оры д+олга дор+огой д+ухи д+ухов ждал+а жил+а забрал+а зам+ах замк+и замк+ом звал+а земл+и к+олокола ком+у к+оротко кров+и ловл+ю люб+ого люб+ой люб+ую м+алого м+елком м+елочи мо+ю мо+я н+ашей н+очи нужн+ы од+ин откр+ою п+али плен+у поднял+а п+омни п+онял понял+а п+осле п+осох пот+ом пр+ава призна+ю прим+у п+ыли равн+о росл+о сад+у сам+ой с+амом самом+у с+ердца смог+у стекл+а сторон+ы судьб+ы так+ая том+у тюрьм+ы уж+е узн+аем узн+аю хитр+о ч+асти шев+елится шр+ифте'''.split()
# typo sentinel is excluded by exact choice check.
m={v.replace('+',''):v for v in default}
specific={
('голоса','lira_chapter_230_support'):'г+олоса',('голоса','lira_class_shaman'):'голос+а',
('двери','route_treasure_left'):'дв+ери',('двери','lira_welcome_truth'):'дв+ери',('двери','memory_guard'):'дв+ери',('двери','lira_chapter_210_prepare'):'дв+ери',
('начала','lira_chapter_220_unite'):'нач+ала',('начала','lira_ending_together'):'начал+а',
('самого','lira_chapter_220_unite'):'с+амого',('самого','lira_branch_elemental_darkness'):'самог+о',
('слова','lira_chapter_060'):'сл+ова',('слова','lira_chapter_110'):'слов+а',
('стены','lira_chapter_010_study'):'ст+ены',('стены','lira_chapter_140'):'стен+ы',('стены','lira_ending_rewrite'):'ст+ены',
('стоит','route_treasure_time'):'ст+оит',('стоит','portal_offer'):'сто+ит',('стоит','lira_branch_destroyer_fists'):'сто+ит',
('стоишь','lira_welcome_strength'):'ст+оишь',('стоишь','lira_chapter_005_power'):'ст+оишь'
}
results={};diff=[];unresolved=[]
for q in h:
 w0=q['word']
 for id,t,marked in q['examples']:
  want=specific.get((w0,id),m.get(w0))
  if want not in q['choices']:
   unresolved.append((w0,id,q['choices']));continue
  matches=[z.lower() for z in re.findall('[А-ЯЁа-яё+]+',marked) if z.lower().replace('+','')==w0]
  if matches and any(z!=want for z in matches):
   diff.append((id,w0,want,matches))
   results.setdefault(id,{})[w0]=want
print('manual differing line/words',len(diff),'unresolved choices',len(unresolved))
for x in diff:print(*x)
print('unresolved distinct',sorted(set(x[0]for x in unresolved)))
(w/'context-overrides.json').write_text(json.dumps(results,ensure_ascii=False,indent=2)+'\n')
