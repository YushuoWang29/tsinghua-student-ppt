"""Create original, explicitly simulated mixed-format inputs; no private case assets."""
import csv
import json
import math
from pathlib import Path
import fitz
from docx import Document

ROOT=Path(__file__).resolve().parent
REPO=ROOT.parents[1]
SCENES=REPO/'skills/tsinghua-student-ppt/assets/scenes'

def save_json(file,data):file.write_text(json.dumps(data,ensure_ascii=False,indent=2),encoding='utf8')
def pdf_report(file,title,sections,accent=(.36,.07,.42)):
    pdf=fitz.open()
    for i,(heading,paragraphs) in enumerate(sections):
        p=pdf.new_page(width=595,height=842)
        p.draw_rect(fitz.Rect(0,0,595,18),fill=accent,color=accent)
        p.insert_text((42,53),title,fontname='china-s',fontsize=11,color=accent)
        p.insert_textbox(fitz.Rect(42,94,550,158),heading,fontname='china-s',fontsize=23,color=accent)
        y=177
        for text in paragraphs:
            used=p.insert_textbox(fitz.Rect(43,y,550,y+134),text,fontname='china-s',fontsize=12,lineheight=1.6,color=(.17,.16,.18))
            if used<0:raise ValueError('Source paragraph overflow: '+heading)
            y+=151
        p.insert_text((43,805),f'原创教学模拟材料  /  {i+1}',fontname='china-s',fontsize=9,color=(.45,.43,.47))
    pdf.save(file)
    for i,p in enumerate(pdf):p.get_pixmap(matrix=fitz.Matrix(1.5,1.5),alpha=False).save(file.with_name(file.stem+f'-{i+1:02}.png'))
    pdf.close()

def write_report(folder,title,sections):
    doc=Document();doc.add_heading(title,0);doc.add_paragraph('原创教学模拟。活动、人物、机构代号、反馈与数值均为测试材料。')
    for heading,paras in sections:
        doc.add_heading(heading,1)
        for p in paras:doc.add_paragraph(p)
    doc.save(folder/'report.docx');pdf_report(folder/'report.pdf',title,sections)

def card(file,title,subtitle,steps,accent=(.13,.45,.43),scene=None):
    pdf=fitz.open();p=pdf.new_page(width=595,height=842)
    p.draw_rect(fitz.Rect(0,0,595,153),fill=accent,color=accent)
    p.insert_textbox(fitz.Rect(38,28,557,92),title,fontname='china-s',fontsize=27,color=(1,1,1))
    p.insert_textbox(fitz.Rect(40,104,557,146),subtitle,fontname='china-s',fontsize=12,color=(1,1,1))
    if scene:p.insert_image(fitz.Rect(40,177,555,402),filename=str(SCENES/scene),keep_proportion=True)
    for i,(head,body) in enumerate(steps):
        y=(433 if scene else 200)+i*(105 if scene else 175)
        p.draw_circle(fitz.Point(58,y+15),16,color=accent,fill=accent)
        p.insert_text((53,y+20),str(i+1),fontsize=13,color=(1,1,1))
        p.insert_textbox(fitz.Rect(91,y-4,552,y+36),head,fontname='china-s',fontsize=19,color=accent)
        if p.insert_textbox(fitz.Rect(91,y+43,552,y+94),body,fontname='china-s',fontsize=12,lineheight=1.3)<0:raise ValueError('Card overflow')
    p.insert_text((40,810),'原创模拟工作物；图片为AI情境示意',fontname='china-s',fontsize=9,color=(.48,.45,.5))
    pdf.save(file);p.get_pixmap(matrix=fitz.Matrix(1.5,1.5),alpha=False).save(file.with_suffix('.png'));pdf.close()

def social():
    folder=ROOT/'social-practice';folder.mkdir(parents=True,exist_ok=True)
    facts={'status':'全部活动、机构代号、访谈、反馈及数字为原创教学模拟；配图为AI情境图',
      'team':{'name':'寻工','members':8,'days':6,'places':['苏州','无锡'],'topic':'制造企业工艺经验与新员工训练'},
      'fieldwork':{'manufacturers':3,'training_centers':1,'production_lines':4,'interview_sessions':8,'people':14,'roles':{'操作人员':6,'工艺工程师':4,'管理人员':2,'培训教师':2},'evening_meetings':4},
      'initial_view':'行前主要关注新设备带来了哪些技能需求。',
      'turning_point':'第二天在甲厂，工艺师连续解释了几次暂停与复查的条件。队员发现，动作顺序容易记，何时作出判断更难描述。',
      'finding':'三个案例都出现动作之外的判断要求，但经验记录与训练方式不同；不能由此推断行业比例。',
      'cases':[
       {'name':'甲厂','type':'精密加工','difficulty':'如何判断定位面需要重新清理','training':'跟随师傅观察与口头说明','record':'工艺单记录顺序，异常依据多为口述','quote':'顺序可以写下来，什么时候该再查一次，要让新同事看到。'},
       {'name':'乙厂','type':'部件装配','difficulty':'如何发现轻微装配干涉','training':'操作卡配合典型错误视频','record':'保留正确与错误动作对照','quote':'新手先看哪里容易错，再练一遍，问题更容易说清。'},
       {'name':'丙厂','type':'小批量工装','difficulty':'如何应对频繁换型','training':'以具体任务带练，结束后复盘','record':'任务记录中保留条件与修改原因','quote':'换了材料和尺寸，同一个办法未必还能照用。'}],
      'outputs':{'report':1,'interview_excerpts':8,'case_cards':3,'skill_map':1,'campus_sharings':1,'attendees':32},
      'feedback':{'from':'培训教师','quote':'材料里有步骤了，还需要把判断的条件写出来。','revision':'在三张案例卡中补入观察信号、暂停条件与复查动作。','status':'卡片修订完成，尚未用于企业正式培训。'},
      'growth':[{'role':'机械专业队员','before':'记录设备型号、参数和动作顺序','after':'沿着一次异常追问判断条件，核对工艺解释'}, {'role':'教育方向队员','before':'讨论课程内容和教学形式','after':'把动作拆成可观察任务，设计典型错误对照'}],
      'next_steps':['与培训教师共同检查三张案例卡','在获得同意后安排小规模试讲','将任务拆解方法带回课程项目']}
    save_json(folder/'facts.json',facts)
    sections=[
      ('我们为什么到工位上去',[
       '寻工支队由8名学生组成，在苏州、无锡开展6天制造企业工艺经验与新员工训练调研。调研对象为3家制造企业和1家培训中心，覆盖4条生产线。对象按照可接待条件与工艺差异选择，不是行业随机样本。',
       '行前的主要问题是：设备更新之后，新员工需要补哪些知识？准备材料围绕设备、岗位和课程展开。现场调研逐步把问题收敛到操作中的判断条件。',
       '这是一份原创教学模拟报告，机构以甲、乙、丙代号出现。全部活动、访谈、反馈和数量是用于测试表达能力的虚构材料。随附照片为AI情境图。']),
      ('从动作顺序，追问判断依据',[
       facts['turning_point'],
       '在甲厂，工艺单记录了先后顺序，但定位面异常时何时暂停、如何复查，需要工艺师结合现场说明。在乙厂，操作卡和错误视频一起使用。丙厂换型频繁，任务记录保留条件变化和修改原因。',
       '支队共开展8场访谈，涉及14名不同受访者，包括6名操作人员、4名工艺工程师、2名管理人员和2名培训教师。4次晚间研讨用于核对描述、调整提问和寻找反例。']),
      ('三种训练做法及其适用背景',[
       '甲厂：精密加工，对定位和清理要求明确。新手跟随师傅观察，动作顺序有工艺单，但异常判断较多依赖口述。记录重点为“为什么这时要停下来复查”。',
       '乙厂：部件装配。通过操作卡和典型错误视频，把轻微干涉等容易忽略的问题呈现出来。记录重点为“什么差异值得新手注意”。',
       '丙厂：小批量工装。任务变化频繁，训练围绕具体任务展开，复盘保留材料、尺寸和操作条件的变化。记录重点为“上一次经验在什么条件下适用”。']),
      ('把调研材料写成训练任务',[
       '支队完成1份调研报告、8份访谈节选、3张案例教学卡和1张技能拆解图谱。校内分享举办1次，模拟签到表记录32名到场者。分享人数只能说明本次活动覆盖。',
       '培训教师反馈：“材料里有步骤了，还需要把判断的条件写出来。”支队据此在3张案例卡中增加观察信号、暂停条件和复查动作。卡片修订完成，尚未用于企业正式培训。',
       '后续计划包括教师审读、小规模试讲，以及将任务拆解方法带回课程项目。是否改善学习表现，需要另行取得试用与学习记录。']),
      ('队员带回来的问题',[
       '机械专业队员开始沿着一次异常追问判断条件，核对工艺解释。教育方向队员把动作拆成可观察任务，并注意典型错误与正确动作之间的区别。',
       '几类队员在晚间研讨中共同修改提问：一个问题由“培训教了什么”变成“新同事在哪一步需要停下来判断”。这说明本次材料中的提问方式发生变化，不等同于长期育人成效。',
       '我们的下一步是先把三张案例卡讲清楚，再进入试讲。报告中的解释来自有限对象与接待场景，不作为制造行业的普遍结论。'])]
    write_report(folder,'工位里的学问：寻工支队调研报告',sections)
    interviews=[]
    sessions=[
      ('甲厂','2名操作人员、1名工艺工程师',facts['cases'][0]['quote'],'定位面残留、支承不稳时，先停下复查。'),
      ('乙厂','2名操作人员、1名工艺工程师',facts['cases'][1]['quote'],'轻微阻滞时不能继续用力压装。'),
      ('丙厂','2名操作人员',facts['cases'][2]['quote'],'换型后核对图号、材料和夹持条件。'),
      ('甲厂','1名工艺工程师','工艺单写顺序，遇到异常还得把判断理由讲给他听。','与首次访谈核对记录范围。'),
      ('乙厂','1名工艺工程师','错误动作留下来，下一位同事才有东西可以比。','正确与错误动作一起说明。'),
      ('丙厂','2名管理人员','任务做完以后，我们会回看条件变在哪里。','记录修改原因。'),
      ('培训中心','1名培训教师',facts['feedback']['quote'],'修订三张案例卡，增加观察、暂停和复查内容。'),
      ('培训中心','1名培训教师','先找一个任务试讲，再看新手具体卡在哪一步。','材料尚未进入企业正式培训。')]
    for i,(place,roles,quote,observation) in enumerate(sessions,1):
        interviews.append(f'## 访谈节选 {i:02}（模拟）\n对象：{place}，{roles}\n提问：新同事最容易忽略什么？\n原话：{quote}\n观察补充：{observation}\n')
    (folder/'interviews.md').write_text('\n'.join(interviews),encoding='utf8')
    (folder/'evening-notes.md').write_text('# 四次晚间研讨（模拟）\n\n第一次：按设备与岗位整理问题。\n第二次：追加暂停和复查条件。\n第三次：比较操作卡、视频与任务带练，保留不同做法。\n第四次：按教师反馈给卡片增加判断条件。\n',encoding='utf8')
    revised=[
      [('观察信号','定位面有无可见残留，工件是否贴合、支承是否稳定。'),('暂停条件','发现异物、贴合不稳或定位异常时暂停，不直接开始试切。'),('复查动作','清理并重新定位，由工艺师复核，再记录处理原因。')],
      [('观察信号','装配时是否出现阻滞，接触位置与示范动作是否一致。'),('暂停条件','出现异常阻力或部件姿态偏斜时暂停，不强行压装。'),('复查动作','对照错误视频检查接触位置，由带教师傅复核后重试。')],
      [('观察信号','换型后的图号、材料、尺寸与夹持条件是否对应。'),('暂停条件','任务条件与原记录不一致时暂停沿用原方案。'),('复查动作','与工艺人员确认调整项，记录修改原因并重新核对。')]]
    for i,case in enumerate(facts['cases'],1):card(folder/f'case-card-{i}.pdf',case['type']+'案例教学卡',case['difficulty'],revised[i-1],accent=[(.36,.07,.42),(.13,.45,.43),(.63,.39,.13)][i-1],scene=['factory.png','floor.png','workbench.png'][i-1])
    (folder/'skill-map.md').write_text('# 技能拆解图谱（模拟）\n\n任务：完成一次工位操作。\n动作顺序：定位、装配、检查。\n判断条件：表面状态、接触反馈、装配间隙。\n训练形式：演示观察、错误对照、任务带练。\n记录载体：工艺单、操作卡、任务复盘。\n',encoding='utf8')
    with (folder/'attendance.csv').open('w',encoding='utf8',newline='') as f:
        w=csv.writer(f);w.writerow(['participant_id','attended','simulation']);w.writerows([[f'S{i:02}',1,True] for i in range(1,33)])
    (folder/'video-demo.srt').write_text('1\n00:00:00,000 --> 00:00:03,000\n[模拟字幕] 先记录动作，再追问判断依据。\n\n2\n00:00:03,000 --> 00:00:06,000\n[模拟字幕] 这段素材用于检查视频索引，不是真实访谈录音。\n',encoding='utf8')
    save_json(folder/'photo-index.json',{'type':'AI情境图，非活动记录','base':'../../../skills/tsinghua-student-ppt/assets/scenes','files':['factory.png','floor.png','discussion.png','workbench.png']})

def personal():
    folder=ROOT/'personal';folder.mkdir(parents=True,exist_ok=True)
    before=[.83,-.91,.67,-1.02,.88,-.76,1.11,-.69,.94,-.87,.73,-.98]
    after=[.31,-.28,.34,-.26,.38,-.22,.29,-.35,.27,-.33,.25,-.30]
    metrics={'before_rmse_mm':math.sqrt(sum(x*x for x in before)/12),'after_rmse_mm':math.sqrt(sum(x*x for x in after)/12)}
    facts={'status':'原创虚构人物与经历，非真实学生履历','name':'林予安','year':'机械工程专业本科三年级','target':'综合优秀奖学金答辩（模拟评选）','criteria':['学习表现','研究探索','服务同学'],
      'academic':{'year1_gpa':3.71,'year2_gpa':3.82,'scale':4.0,'credits':92,'course_project':'低成本视觉标定台'},
      'project':{'title':'低成本视觉标定台','own_role':'相机支架、装配方案与标定操作流程','teammate_role':'目标检测程序与数据记录界面','versions':[{'name':'第一版','change':'单点夹紧，快速安装','problem':'重复拆装后方向容易偏移'},{'name':'第二版','change':'加入定位键','problem':'悬臂受力时仍有位移'},{'name':'第三版','change':'缩短悬臂，双螺钉防转','problem':'本次重复装配测试误差减小'}],'trials':12,'before':before,'after':after,**metrics,'scope':'同一模拟台架、同一目标、每版12次重复装配后的定位误差；不能推断其他装置表现。'},
      'service':{'workshops':2,'unique_people':18,'attendance_times':24,'responses':14,'cards':3,'quote':'照着操作卡，我终于知道第一张照片应该先检查什么。','quote_scope':'一份模拟参与者反馈','own_role':'编写三张操作卡，组织演示与答疑','team_role':'两名同学协助设备准备与现场指导'},
      'future':['进一步检查不同光照下的误差','完善支架装配说明','继续收集新同学使用操作卡时的问题']}
    save_json(folder/'facts.json',facts)
    with (folder/'repeatability.csv').open('w',encoding='utf8',newline='') as f:
        w=csv.writer(f);w.writerow(['trial','before_mm','after_mm']);w.writerows(zip(range(1,13),before,after))
    sections=[('学习与项目背景',[f'林予安，机械工程专业本科三年级。模拟评选关注学习表现、研究探索和服务同学。已修92学分，第一学年GPA为3.71/4.00，第二学年为3.82/4.00。',
      '课程项目是低成本视觉标定台。本人承担相机支架、装配方案和标定操作流程；队友负责目标检测程序与数据记录界面。整个系统成果属于团队。',
      '第一次把相机装好时，画面看起来很清楚。但重复拆装之后，同一目标的定位结果会发生偏移。这使本人开始把安装和校核过程当作测量系统的一部分。']),
      ('三版支架与重复装配测试',['第一版采用单点夹紧，安装方便，但拆装后方向容易偏移。第二版加入定位键，仍发现悬臂受力位移。第三版缩短悬臂，采用双螺钉防转。',
       f'同一模拟台架、同一目标，每个被比较版本进行12次重复装配测试。第一版定位误差RMSE为{metrics["before_rmse_mm"]:.3f}毫米，第三版为{metrics["after_rmse_mm"]:.3f}毫米。全部原始值见repeatability.csv。',
       '这些数值是原创模拟记录，不是硬件实测。记录用于检查PPT是否保留条件、本人角色和数据对应，不能证明真实装置性能。']),
      ('把操作流程交给同学',['本人编写三张操作卡，分别说明装配检查、拍摄检查和标定结果核对。两次工作坊共有18名不同参与者、24人次到场，收到14份反馈。',
       '一份模拟反馈写道：“照着操作卡，我终于知道第一张照片应该先检查什么。”这只能代表该份反馈，不是参与者总体能力改善的测量结果。',
       '后续希望继续检查不同光照下的误差，完善装配说明，并收集新同学使用操作卡时的问题。奖学金答辩回到学习、研究与服务三项标准，不使用竞选任期承诺。'])]
    write_report(folder,'林予安：个人经历与项目记录',sections)
    cards=[('装配前，先看定位面','让每次安装回到相同条件',[('检查接触面','清理定位面，确认没有颗粒或残留。'),('按顺序紧固','先对准定位键，再交替紧固双螺钉。'),('记录版本','记录支架版本、紧固方式和异常。')]),('第一张照片，先看清楚','拍摄检查卡',[('检查画面','目标完整入镜，边缘清晰。'),('检查光照','保留目标纹理，避免强烈反光。'),('保存条件','记录曝光、距离和光照条件。')]),('得到数字，再问它从哪里来','标定结果核对卡',[('核对输入','图像与记录编号一一对应。'),('查看异常','回看误差较大的样本和安装情况。'),('保留原值','同时保存原始图像、结果和说明。')])]
    for i,(t,sub,steps) in enumerate(cards,1):card(folder/f'operation-card-{i}.pdf',t,sub,steps,accent=[(.36,.07,.42),(.13,.45,.43),(.58,.38,.13)][i-1])
    with (folder/'attendance.csv').open('w',encoding='utf8',newline='') as f:
        w=csv.writer(f);w.writerow(['participant_id','session1','session2']);w.writerows([[f'P{i:02}',int(i<=12),int(i>6)] for i in range(1,19)])
    save_json(folder/'photo-index.json',{'type':'AI情境图，非本人照片','base':'../../../skills/tsinghua-student-ppt/assets/scenes','files':['workbench.png','discussion.png']})

def professional():
    folder=ROOT/'professional'
    sections=[('模型与参数',['采用两个集总热容：加热体与被加热板。两者通过导热系数k连接，各自向环境散热；传感器使用一阶滞后模型。输入是受限加热功率，输出是板温，控制器仅使用传感器温度。',
      'Ch=40 J/K，Cp=100 J/K，k=3 W/K，hh=0.15 W/K，hp=0.30 W/K，传感器时间常数8 s，最大功率80 W。初始温度与环境温度均为25 C，目标60 C。参数人为设定，不代表某个真实装置。',
      '热平衡：Ch*dTh/dt=P-k*(Th-Tp)-hh*(Th-Ta)；Cp*dTp/dt=k*(Th-Tp)-hp*(Tp-Ta)。传感器：tau*dTm/dt=Tp-Tm。使用显式欧拉积分，dt=0.2 s，名义仿真720 s。']),
      ('控制器与实验条件',['比较开关控制、普通PI和抗饱和PI。PI的Kp=6 W/K，Ki=0.08 W/(K*s)，功率裁剪至0至80 W。抗饱和版本在饱和且误差推动继续饱和时暂停积分，其余时刻正常积分。',
      '名义响应使用相同模型、初值与目标。扰动实验在360 s把环境温度由25 C降至15 C。灵敏度取k=2、3、4 W/K与传感器时间常数2、8、16 s的九种组合，检查抗饱和PI。',
      '失效条件将目标改为80 C、功率上限改为20 W。稳态热平衡给出可达温度上限，不能靠增加积分解决功率不足。完整计算、原始轨迹和指标定义保存在simulate.py与results.json。'])]
    write_report(folder,'薄板加热的受限功率控制：计算模型说明',sections)
    (folder/'lab-notes.md').write_text('# 数值实验记录\n\n模型为教学用两节点热系统，未进行硬件实验。\n每个控制器使用相同积分步长、初值和模型。\n超调和稳定时间在0–360秒内计算；扰动在360秒施加，单独观察恢复过程。\n输入限制：不能把控制器计算输出直接当作实际功率，必须裁剪。\n稳定时间定义：目标正负1摄氏度，未稳定记null。\n',encoding='utf8')

if __name__=='__main__':
    social();personal();professional();print('Prepared original mixed-format fixtures in evals/v1.1')
