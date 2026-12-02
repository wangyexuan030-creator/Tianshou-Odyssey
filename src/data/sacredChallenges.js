import {shuffle} from './cards.js';

const option=(id,text,art)=>({id,text,art});
export const sacredNodes={
  S01:{id:'S01',name:'大红门',mark:'神',scene:1,seconds:20,type:'single',
    intro:'大红门是十三陵神道的起点，也是进入陵区的礼仪性入口。红墙、门券与笔直的道路共同营造出庄严的空间。',
    prompt:'大红门在十三陵神道中的主要作用是什么？',
    options:[option('ritual','陵区的礼仪性入口'),option('sacrifice','祭祀的主要场所'),option('residence','皇帝日常居住的宫殿')],answer:['ritual'],
    hint:'想一想：从这里开始，人们正式进入陵区。',explanation:'大红门承担陵区礼仪性入口的作用，是神道旅程的起点。'},
  S02:{id:'S02',name:'石碑亭',mark:'碑',scene:2,seconds:20,type:'find',
    intro:'碑亭内的神功圣德碑记述帝王功德。观察石刻时，既可以看文字，也可以留意碑额与碑座。本题使用教学字面，帮助辨认字形。',
    prompt:'在石面上的字格中，找出指定的字。',options:['神','道','碑','陵','明','德','山','门','文'].map(char=>option(char,char)),
    hint:'先辨认指定字的偏旁，再比较字格中的字形。',explanation:'碑刻承载着历史信息。本题石面与文字为字形教学示意，不是实物碑文摹本。'},
  S03:{id:'S03',name:'石像生',mark:'石',scene:3,seconds:30,type:'multiple',
    intro:'神道两侧排列着石质仪仗，包括石兽和文武官员。它们以成对、对称的布局，表现帝陵的威仪与守卫。',
    prompt:'选出属于十三陵神道石像生的成员（多选，选全且不多选）。',
    options:[option('official','文臣',7),option('elephant','石象',8),option('camel','骆驼',9),option('lion','石狮',10),option('horse','石马',11),option('ox','石牛',12)],
    answer:['official','elephant','camel','lion','horse'],hint:'文臣、象、骆驼、狮、马都在神道仪仗之中；留意石牛这一项。',
    explanation:'本题中的文臣、石象、骆驼、石狮和石马均属于神道石像生；石牛是干扰项。'},
  S04:{id:'S04',name:'龙凤门',mark:'纹',scene:4,seconds:30,type:'multiple',
    intro:'龙凤门又称棂星门，是神道上的重要建筑。龙凤装饰承载着帝陵礼制与祥瑞寓意；本页图片为纹饰识别示意。',
    prompt:'从以下示意图中，选出“龙凤”对应的两种纹饰（选择两项）。',
    options:[option('dragon','盘龙纹',13),option('phoenix','凤鸟纹',14),option('lotus','莲花纹',15),option('waves','海水纹',16)],answer:['dragon','phoenix'],
    hint:'寻找带龙首、爪的盘龙，以及有羽翼、长尾的凤鸟。',explanation:'龙与凤是本题的两种目标纹饰。图片是辨识纹样的教学插画，不是建筑实物拓片。'},
  S05:{id:'S05',name:'长陵入口',mark:'道',scene:5,seconds:30,type:'order',
    intro:'长陵是明成祖朱棣与徐皇后的合葬陵。走到这里，回顾神道前四站的先后次序，完成本次探索。神道印记与长陵陵墓印章分别收集。',
    prompt:'按从入口向长陵前进的顺序，依次点击四个节点。',
    options:[option('S01','大红门',1),option('S02','石碑亭',2),option('S03','石像生',3),option('S04','龙凤门',4)],answer:['S01','S02','S03','S04'],
    hint:'从大红门出发，先看碑亭，再看石像生，经过龙凤门。',explanation:'正确次序：大红门 → 石碑亭 → 石像生 → 龙凤门。此前遗漏印记也可以参加本题；通过本题只获得道印。'},
};

export function createSacredVisit(nodeId,random,now){
  const node=sacredNodes[nodeId],options=shuffle(node.options.map(o=>o.id),random);
  const target=node.type==='find'?node.options[Math.floor(random()*node.options.length)].id:null;
  return {stage:'question',selected:[],options,target,startedAt:now,deadline:now+node.seconds*1000};
}
export function sacredAnswer(nodeId,visit){return sacredNodes[nodeId].type==='find'?[visit.target]:sacredNodes[nodeId].answer;}
export function sacredCorrect(nodeId,visit){
  const answer=sacredAnswer(nodeId,visit),selected=visit.selected;
  return selected.length===answer.length&&(sacredNodes[nodeId].type==='order'
    ?answer.every((id,i)=>selected[i]===id):answer.every(id=>selected.includes(id)));
}
