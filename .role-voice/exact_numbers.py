import re
def numeric_words(s):
 units={1:"один",2:"два",3:"три",4:"четыре",5:"пять",6:"шесть",7:"семь",8:"восемь",9:"девять",10:"десять",15:"пятнадцать",20:"двадцать",30:"тридцать",40:"сорок",50:"пятьдесят",60:"шестьдесят",70:"семьдесят",80:"восемьдесят",90:"девяносто"}
 ordinal={1:"первый",2:"второй",3:"третий",4:"четвертый",5:"пятый",6:"шестой",7:"седьмой",8:"восьмой",9:"девятый",10:"десятый",15:"пятнадцатый",20:"двадцатый",30:"тридцатый",40:"сороковой",50:"пятидесятый",60:"шестидесятый",70:"семидесятый",80:"восьмидесятый",90:"девяностый",100:"сотый",200:"двухсотый"}
 def expand(m):
  n=int(m.group(1));suffix=m.group(2);h=(n//100)*100;t=n%100
  if n>250 or n<1:return m.group(0)
  hs={0:"",100:"сто",200:"двести"}.get(h)
  if suffix and t==0:return ordinal.get(n,m.group(0))
  word=(ordinal if suffix else units).get(t)
  if t==0 and not suffix:return hs
  if word is None:
   ten=t//10*10;u=t%10
   if ten not in units or u not in (ordinal if suffix else units):return m.group(0)
   word=units[ten]+" "+(ordinal if suffix else units)[u]
  return (hs+" "+word).strip()
 # Written Russian floor labels may omit the ordinal ending: "190 этаж".
 # Only a bare number before singular nominative этаж is expanded as an ordinal.
 s=re.sub(r"(?<![а-я0-9])(\d{1,3})(?=\s+этаж\b)",lambda m:m.group(1)+"-й",s.lower())
 return re.sub(r"(?<![а-я0-9])(\d{1,3})(-(?:й|ый|ой))?(?![а-я0-9])",expand,s.lower())
