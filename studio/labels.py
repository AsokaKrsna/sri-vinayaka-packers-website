from PIL import Image,ImageDraw,ImageFont
from pathlib import Path
Path("labels").mkdir(exist_ok=True)
blue='#10389d'
paper='#fff9ef'
def start(w,h,bg=paper):
 global im,d
 im=Image.new('RGB',(w,h),bg)
 d=ImageDraw.Draw(im)
def text(x,y,label,size,ink=blue):
 d.text((x,y),label,font=ImageFont.truetype('DejaVuSans-Bold.ttf',size),fill=ink,anchor='lm')
def save(i):im.save(f'labels/{i}.ppm')
names=['Sofa','Fridge','TV unit','Armchair','Television','Coffee table','Floor lamp','Wall art','Books','Ceramics']
for i,s in enumerate(names):
 start(400,235)
 text(16,63,str(i+1).zfill(2),105)
 text(190,48,'SVPM',48)
 text(190,90,'HANDLE WITH CARE',17)
 text(20,142,s.upper(),32,'#18160f')
 for x in range(18,375,7):d.rectangle((x,177,x+1+x%5,213),'#292725')
 save(i)
start(2048,640,'#fffdf6')
text(60,218,'Sri Vinayaka',270)
text(75,461,'P A C K E R S   &   M O V E R S',105)
d.rectangle((80,555,1910,580),'#f8a020')
save(10)
start(720,950)
text(60,105,'Sri Vinayaka',59)
text(62,171,'HOUSEHOLD INVENTORY',28)
d.line((60,210,650,210),blue,4)
for i,s in enumerate(names):
 text(60,254+i*49,str(i+1).zfill(2)+'     '+s,30,'#242321')
 d.line((60,279+i*49,650,279+i*49),'#b6b7bf',2)
text(60,763,'10 PIECES',26)
text(60,897,'Received by',22)
d.line((60,867,648,867),blue,1)
save(11)
start(450,138)
checked='#087145'
d.rectangle((5,5,445,133),paper,checked,10)
text(31,69,'CHECKED',71,checked)
save(12)
for i,s in enumerate(['VIJAYAWADA','HYDERABAD','NH 65']):
 start(900,245,'#086650')
 d.rounded_rectangle((9,9,890,236),20,outline='white',width=8)
 text(45,120,s,94,'white')
 d.line((793,188,793,59),'white',14)
 d.line((746,110,793,56,840,110),'white',14)
 save(13+i)
