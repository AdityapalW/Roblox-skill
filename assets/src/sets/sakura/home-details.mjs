import {unit} from './export.mjs';
export function details({B,C,S,oval,frame,lantern,line,pot,house,wood,oak,dark,jade,gold,red,blue,ink,cream,lamp,mark,light,mesh,T,M}){
 const pi=Math.PI;
 // Sliding wood-and-paper leaves parked just inside the existing jambs
 for(const k of [-1,1]){
  const n=house.children.length,x=k*1.53,z=-.236;
  B(x,1.25,z,1.01,2.49,.052,'cea675');
  for(let i=-4;i<=4;i++)B(x+i*.117,1.27,z+.049,.033,2.45,.049,dark);
  for(let h of [.08,.63,1.56,2.44])B(x,h,z+.055,1.01,.061,.075,oak);
  B(x-k*.382,1.15,z+.13,.046,.33,.05,gold);
  for(let i=-3;i<=3;i++)B(x+i*.148,1.274,z-.051,.032,2.45,.048,oak);
  for(let y of [.063,.654,1.59,2.439])B(x,y,z-.056,1.012,.069,.073,dark);
  B(x-k*.382,1.15,z-.113,.046,.33,.05,gold);
  unit(house,n,k<0?'EntryLeft':'EntryRight',[x,0,z],'Close local X '+(-k*1.025)+' m');
  // Rain chain and splash pot
  for(let i=0;i<21;i++)mesh(house,new T.TorusGeometry(.076,.012,5,12),M(gold),[k*3.71,2.69-.136*i,1.782],[0,i%2*pi/2,0]);
  C(k*3.71,-.279,1.78,.312,.431,'526668',.211);C(k*3.71,-.068,1.78,.275,.014,'49555a');
  for(let j=0;j<6;j++)B(k*1.55,.12+.018*j,1.311,.18,.009,.18,gold);
 }
 for(let y of [.021,2.53])B(0,y,-.236,4.25,.041,.169,oak);
 // Slippers by the entry and a pair of hooks with a canvas satchel
 for(let j=0;j<2;j++){
  const x=-1.39-j*.29;
  oval(x,.043,-.755,.125,.043,.244,'79362b');
  oval(x,.076,-.81,.114,.069,.169,'ba7251');
  oval(x,.107,-.737,.092,.036,.09,ink);
 }
 B(-2.72,1.76,-.128,1.25,.118,.08,oak);
 for(let i=0;i<3;i++)C(-3.11+.38*i,1.76,-.22,.035,.17,gold,.035,12,[pi/2,0,0]);
 const bag=house.children.length;
 for(let k of [-1,1])line([-2.73,1.77,-.27],[-2.73+k*.255,1.151,-.313],.024,dark);
 S(-2.73,.945,-.316,.631,.49,.195,'406366');
 S(-2.73,1.06,-.424,.607,.24,.032,'537d76');
 B(-2.73,.933,-.457,.1,.134,.024,gold);
 unit(house,bag,'LiamSatchel',[-2.73,1.77,-.27],'Pivot at hook');
 // Granny's cards, lacquered box and pottery in the display alcove
 for(let i=0;i<4;i++){
  const x=-2.051+.125*i;
  B(x,.226+i*.006,-5.251,.154,.009,.229,i===2?cream:red,[0,.19*i,0]);
  B(x,.231+i*.006,-5.251,.122,.003,.201,i===2?red:'c0935b',[0,.19*i,0]);
 }
 for(let j=0;j<2;j++){
  B(-2.077,.298+j*.125,-5.56,.606,.122,.276,j?ink:red);
  B(-2.077,.362+j*.125,-5.56,.612,.009,.276,gold)
 }
 for(let a of [-1,1])line([.48+a*.69,1.353,-5.856],[.48+a*.69,1.619,-5.355],.037,dark);
 // Japanese transom and a clock over the passage
 for(let i=0;i<22;i++)B(-3.37+i*.221,3.006,-5.876,.037,.551,.047,oak,[0,0,i%2?.391:-.391]);
 for(let y of [2.739,3.282])B(-1.05,y,-5.876,4.867,.052,.124,dark);
 C(2.315,3.01,-5.868,.314,.103,dark,.314,36,[pi/2,0,0]);
 C(2.315,3.01,-5.806,.272,.035,cream,.272,36,[pi/2,0,0]);
 for(let i=0;i<12;i++){
  const a=i*pi/6;B(2.315+.225*Math.sin(a),3.01+.225*Math.cos(a),-5.784,.019,.047,.008,ink,[0,0,-a])
 }
 for(let [id,len,a] of [['Hour',.122,-2.1],['Minute',.195,1.4]]){
  const t=house.children.length;
  B(2.315,3.01+len*.5,-5.769,len>.15?.012:.021,len,.014,ink);
  unit(house,t,'Clock'+id,[2.315,3.01,-5.769],'Rotate local Z').rotation.z=a
 }
 // Bedside book, spine, paper edge, bookmark and reading glasses
 B(.723,.726,-11.121,.331,.071,.413,red,[0,.12,0]);B(.723,.727,-11.121,.323,.044,.415,cream,[0,.12,0]);
 B(.764,.735,-10.891,.033,.013,.111,gold,[0,.12,0]);
 for(let i of [-1,1])mesh(house,new T.TorusGeometry(.062,.007,6,24),M(ink),[.72+i*.076,.776,-11.119],[pi/2,0,0]);
 B(.721,.779,-11.119,.044,.013,.011,ink);
 for(let i of [-1,1])line([-3.375,2.308,-7.803+i*.47],[-3.462,2.824,-7.803+i*.47],.012,ink);
 // Pinboard beside the bed
 frame(-3.382,-7.803,pi/2,()=>{
  B(0,1.827,0,1.307,.988,.074,dark);B(0,1.827,.05,1.21,.894,.057,'c19060');
  for(let j=0;j<4;j++){
   const x=j%2?.295:-.278,y=j>1?1.641:2.043;
   B(x,y,.091,.406,.327,.012,j===1?'f7c982':cream,[0,0,j*.043-.055]);
   for(let i=0;i<4;i++)B(x-.015,y+.052-i*.041,.101,.284-i*.023,.009,.005,j%2?red:blue);
   oval(x,y+.131,.12,.023,.023,.023,red)
  }
 });
 // Floor basket and rolled blankets
 C(-2.814,.248,-10.752,.423,.494,'98613e',.342);
 for(let i=0;i<8;i++)C(-2.814,.056+i*.06,-10.752,.36+i*.01,.016,wood);
 for(let i=0;i<3;i++){
  const x=-3.014+i*.189;
  C(x,.554,-10.758,.126,.364,[blue,jade,cream][i]);
  C(x,.741,-10.758,.064,.009,ink)
 }
 // Lowered shade and pools of light at the desk
 C(2.871,1.382,-9.515,.139,.021,lamp);light('Study shade',2.834,1.27,-9.54,.29,'#ffd69a');
 mark('desk_paper',2.9,.971,-9.603,'Desk writing surface');
 mark('hallway',2.344,0,-4.936,'Approach bedroom');
 mark('threshold',0,0,.595,'Top landing');
}
