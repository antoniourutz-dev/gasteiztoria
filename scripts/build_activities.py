"""Add learning activities to the existing bilingual pages and notebook reader."""
import ast
import json
from html import escape as h
from pathlib import Path
import re
import shutil

from build_records import ROUTES

HERE = Path(__file__).parent
WALKS = {'atlasa':'trena', 'jauziak':'trena', 'historia':'muinoa',
         'industria':'zaramaga', 'siglo-xix':'azoka'}
LABELS = ('Familias y colegios','Familiak eta ikastetxeak')


def replace_once(page, old, new):
    if page.count(old) != 1:
        raise ValueError('Review template '+old)
    return page.replace(old, new)


def publish(out):
    tasks = json.loads((HERE/'activities.json').read_text())
    chapters = [c for c in json.loads((out/'cuadernos.json').read_text())['chapters']
                if c['status']=='available']
    keys = [c['href'][1:] for c in chapters]
    reader = out/'notebooks.js'
    script = reader.read_text()
    goals = {key:ast.literal_eval(values) for key,values in re.findall(
        r"^    '?([a-z-]+)'?:(\[.*\]),?$",script,re.M)}
    if set(keys)!=set(tasks) or set(keys)!=set(goals):
        raise ValueError('Check activities against the current notebook edition')

    def file(url):
        return out/(url.lstrip('/')+'.html')

    def resource(ref,lang,label):
        family,slug = ref.split('/')
        path = ROUTES[family][lang]+'/'+slug
        if not file(path).is_file():
            raise ValueError('Missing bilingual source '+path)
        return f'<a href="{path}">{h(label)} →</a>'

    for lang,base in ROUTES['notebooks'].items():
        eu = lang=='eu'
        def t(es,basque):return basque if eu else es
        title = t(*LABELS)
        directory = file(base).read_text()
        # The same seven directory entries open their activities when selected.
        intro = t('Elegid un cuaderno para resolver tres retos en grupo.',
                  'Aukeratu koaderno bat taldean hiru erronka egiteko.')
        marker='<ul class="directory">'
        directory=replace_once(directory,marker,
            f'<h2 id="actividades">{title}</h2><p>{intro}</p>'+marker)
        for c in chapters:
            key=c['href'][1:]
            path=base+'/'+c['id']
            goal=h(goals[key][eu])
            # Keep the regular reading link alongside the direct activity link.
            end=h(c['title'][lang])+'</a></li>'
            directory=replace_once(directory,end,h(c['title'][lang])+'</a>'
                +f'<small>{goal}</small><a class="startTasks" href="{path}#actividades">'
                +t('Hacer las actividades','Egin jarduerak')+' →</a></li>')
            if len(tasks[key])!=3:raise ValueError(key)
            parts=['<details id="actividades" class="learning">',
                   '<summary>'+title+' · '+t('3 retos','3 erronka')+'</summary>',
                   '<div class="taskBody"><p class="taskGoal">'+goal+'</p>']
            if key=='guerra':
                parts.append('<p>'+t('Para leer con una persona adulta. Se habla de la represión y sus consecuencias.',
                    'Heldu batekin irakurtzeko. Errepresioa eta haren ondorioak lantzen dira.')+'</p>')
            parts.append('<p>'+t('Hablad sobre cada pregunta y elegid una respuesta. Podéis consultar la lectura de abajo o abrir la pista de cada parada.',
                'Eztabaidatu galdera bakoitza eta aukeratu erantzun bat. Beheko irakurgaia kontsultatu edo geldialdi bakoitzeko pista ireki dezakezue.')+'</p>')
            parts.append('<div class="taskActions" hidden><output aria-live="polite"></output><button type="button" id="printTasks">'+t('Imprimir actividades','Inprimatu jarduerak')+'</button></div>')
            page=file(path).read_text()
            for i,stop in enumerate(tasks[key],1):
                q=stop[lang]
                if not all(q.values()) or q['answer']==q['other']:raise ValueError((key,i))
                parts.append(f'<section class="task" id="task-{i}"><h3>{i} · {h(q["title"])}</h3>'
                    +'<fieldset><legend>'+h(q['question'])+'</legend>')
                options=['answer','other']
                if (int(c['id'])+i)%2:options.reverse()
                for role in options:
                    parts.append(f'<button type="button" aria-pressed="false" data-option="{role}">'+h(q[role])+'</button>')
                label=t('Consultar la pista','Ikusi pista')
                if stop['ref'].startswith('reading/'):
                    # Point at the exact quote or date in the existing notebook.
                    needle=stop['ref'].split('/',1)[1]
                    passage,=re.findall(r'<p>[^<]*'+re.escape(needle)+r'[^<]*</p>',page)
                    page=replace_once(page,passage,
                        f'<p id="clue-{i}" tabindex="-1">'+passage[3:]
                        +f'<a class="taskReturn" href="#task-{i}">'+t('Volver al reto','Itzuli erronkara')+' ↑</a>')
                    hint=f'<a href="#clue-{i}">{label} →</a>'
                else:
                    hint=resource(stop['ref'],lang,label)
                parts.append('</fieldset><p role="status"></p><p class="reason" hidden>'+h(q['why'])+'</p>'
                    +hint
                    +'<noscript><details><summary>'+t('Comprobar','Egiaztatu')+'</summary>'
                    +h(q['answer'])+' · '+h(q['why'])+'</details></noscript></section>')
            if key in WALKS:
                ref='walks/'+WALKS[key]
                walk=file(ROUTES['walks'][lang]+'/'+WALKS[key]).read_text()
                name=walk.split('<h1>',1)[1].split('</h1>',1)[0]
                parts.append('<p>'+resource(ref,lang,t('Paseo relacionado','Lotutako ibilaldia')+' · '+name)+'</p>')
            parts.append('<div class="taskActions" hidden><button type="button" id="resetTasks">'
                      +t('Volver a empezar','Hasi berriro')+'</button>'
                      +f'<a href="{base}#actividades">'+t('Elegir otro cuaderno','Aukeratu beste koaderno bat')+' →</a></div></div></details>')
            page=replace_once(page,'</h1>','</h1>'+''.join(parts))
            page=replace_once(page,'</head>','<script defer src="/activities.js"></script></head>')
            file(path).write_text(page)
        file(base).write_text(directory)

    # Reuse the reader's active chapter, language and hand-authored completion state.
    marker="    $('guideBar').hidden = current==='koadernoak';"
    extra="""
    const base=%s;
    const activity=$('chapterTasks');
    activity.hidden=idx<0;
    if(idx>=0)activity.href=base[lang]+'/'+chapters[idx].id+'#actividades';
    $('allTasks').href=base[lang]+'#actividades';
""" % json.dumps(ROUTES['notebooks'])
    reader.write_text(replace_once(script,marker,marker+extra))
    index=out/'index.html'
    home=index.read_text()
    marker='<p id="notebookProgress"'
    home=replace_once(home,marker,'<a id="allTasks" href="/eu/koadernoak#actividades" data-es="Familias y colegios · Ver actividades →">Familiak eta ikastetxeak · Ikusi jarduerak →</a>'+marker)
    marker='<span id="guidePosition"></span>'
    home=replace_once(home,marker,marker+'<a id="chapterTasks" hidden data-es="Actividades →">Jarduerak →</a>')
    index.write_text(home)
    shutil.copyfile(HERE/'activities.js',out/'activities.js')
    with (out/'records.css').open('a') as css:
        css.write('\n'+(HERE/'activities.css').read_text())
    print('Notebook activities per language:',sum(map(len,tasks.values())))


if __name__=='__main__':
    publish(Path('site-output'))
