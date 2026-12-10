#!/usr/bin/env python3
"""Generate 1600x900 mockups for Tsar Gory 2.0 visual concept v2."""
import random
import subprocess
from pathlib import Path

BASE = Path("/home/dablohlohlohfck/Work/Царь 2.0")
OUT = Path(__file__).resolve().parent
HTML = OUT / "html"
MOCK = OUT / "mockups"
HTML.mkdir(parents=True, exist_ok=True)
MOCK.mkdir(parents=True, exist_ok=True)

def uri(p):
    return (BASE / p).resolve().as_uri()

PAVLOV = uri("1-ый этап/images/01_pavlov.jpg")
NASONKIN = uri("1-ый этап/images/05_nasonkin.jpg")
STAGE10 = uri("2-ый этап/images/stage_10.png")

CSS = r"""
:root{
  --bg0:#03060d; --bg1:#07101f; --panel:rgba(12,22,40,.88); --panel2:rgba(7,14,27,.82);
  --line:rgba(93,128,170,.28); --line2:rgba(120,160,205,.45);
  --gold:#e8b85c; --gold2:#f7d792; --gold3:#9a722f;
  --cyan:#7ad8e8; --cyan2:#c3f5fb;
  --red:#ef6b5b; --red2:#ff9b8f; --green:#6fd39a;
  --text:#eef3fb; --muted:#9aa8bf; --dim:#6d7c93;
}
*{box-sizing:border-box;}
html,body{margin:0;padding:0;background:#000;}
body{font-family:Noto Sans,'Liberation Sans',sans-serif;}
.screen{position:relative;width:1600px;height:900px;overflow:hidden;color:var(--text);background:var(--bg0);}
.bg{position:absolute;inset:0;
  background:
    radial-gradient(900px 620px at 78% 12%, rgba(64,150,190,.16), transparent 62%),
    radial-gradient(760px 520px at 8% 92%, rgba(210,160,80,.11), transparent 62%),
    radial-gradient(900px 700px at 50% 40%, rgba(20,50,90,.18), transparent 70%),
    linear-gradient(155deg,#050a15 0%,#03060d 52%,#02040a 100%);
}
.bg:after{content:'';position:absolute;inset:0;box-shadow:inset 0 0 240px 90px rgba(0,0,0,.72);}
.grid{position:absolute;inset:0;background-image:
  linear-gradient(rgba(120,175,220,.045) 1px,transparent 1px),
  linear-gradient(90deg,rgba(120,175,220,.045) 1px,transparent 1px);
  background-size:80px 80px;
  mask-image:radial-gradient(ellipse at 50% 45%,#000 0%,transparent 78%);
  -webkit-mask-image:radial-gradient(ellipse at 50% 45%,#000 0%,transparent 78%);
}
.glow{position:absolute;border-radius:50%;filter:blur(90px);opacity:.45;pointer-events:none;}
.star{position:absolute;background:#dfeeff;border-radius:50%;}
.star.big{box-shadow:0 0 10px rgba(170,220,255,.9);}
.horizon{position:absolute;left:0;right:0;top:574px;height:1px;background:linear-gradient(90deg,transparent,rgba(122,216,232,.25),transparent);}
.top{position:absolute;left:64px;right:64px;top:44px;display:flex;align-items:flex-start;justify-content:space-between;gap:40px;z-index:5;}
.kicker{font:600 13px Noto Sans Mono,monospace;letter-spacing:.22em;text-transform:uppercase;color:var(--gold);}
.title{font:700 50px Montserrat,sans-serif;letter-spacing:-.02em;line-height:1.02;margin-top:8px;}
.subtitle{font:400 19px Noto Sans;color:var(--muted);margin-top:8px;}
.timerbox{text-align:right;min-width:220px;}
.timer{font:700 64px Noto Sans Mono,monospace;line-height:1;color:var(--gold);text-shadow:0 0 26px rgba(232,184,92,.28);}
.timer-label{font:500 12px Noto Sans Mono,monospace;letter-spacing:.18em;color:var(--muted);margin-top:8px;}
.progress{display:flex;gap:8px;margin-top:18px;}
.progress i{display:block;width:34px;height:5px;border-radius:2px;background:#1b2a40;}
.progress i.done{background:var(--gold);}
.progress i.current{background:var(--gold);box-shadow:0 0 14px rgba(232,184,92,.85);}
.panel{position:absolute;background:linear-gradient(180deg,rgba(13,24,42,.92),rgba(6,12,24,.84));
  border:1px solid var(--line);border-radius:18px;
  box-shadow:0 30px 90px rgba(0,0,0,.48),inset 0 1px 0 rgba(255,255,255,.045);}
.panel:before{content:'';position:absolute;left:28px;right:28px;top:0;height:2px;
  background:linear-gradient(90deg,transparent,var(--gold),transparent);opacity:.75;}
.corners i{position:absolute;width:18px;height:18px;border-color:rgba(232,184,92,.7);border-style:solid;border-width:0;}
.corners i:nth-child(1){left:-1px;top:-1px;border-left-width:2px;border-top-width:2px;border-top-left-radius:6px;}
.corners i:nth-child(2){right:-1px;top:-1px;border-right-width:2px;border-top-width:2px;border-top-right-radius:6px;}
.corners i:nth-child(3){left:-1px;bottom:-1px;border-left-width:2px;border-bottom-width:2px;border-bottom-left-radius:6px;}
.corners i:nth-child(4){right:-1px;bottom:-1px;border-right-width:2px;border-bottom-width:2px;border-bottom-right-radius:6px;}
.btn{display:inline-flex;align-items:center;justify-content:center;height:56px;padding:0 28px;
  border:1px solid rgba(232,184,92,.42);border-radius:12px;background:rgba(232,184,92,.055);
  color:var(--gold2);font:600 15px Montserrat;letter-spacing:.12em;text-transform:uppercase;white-space:nowrap;}
.btn.primary{background:linear-gradient(180deg,rgba(232,184,92,.24),rgba(232,184,92,.08));
  border-color:var(--gold);color:#fff;box-shadow:0 0 28px rgba(232,184,92,.18);}
.btn.ghost{border-color:rgba(122,216,232,.35);color:var(--cyan2);background:rgba(122,216,232,.05);}
.label{font:600 12px Noto Sans Mono,monospace;letter-spacing:.2em;text-transform:uppercase;color:var(--dim);}
.value{font:400 26px Noto Sans;color:var(--text);line-height:1.35;}
.mono{font-family:Noto Sans Mono,monospace;}
.chip{display:flex;align-items:center;gap:14px;padding:12px 18px;border:1px solid var(--line);
  border-radius:12px;background:rgba(10,19,34,.72);}
.chip .n{font:700 18px Noto Sans Mono;color:var(--gold);}
.chip .t{font:600 15px Montserrat;letter-spacing:.04em;color:var(--text);}
.chip .s{margin-left:auto;font:700 18px Noto Sans Mono;color:var(--cyan2);}
"""

STARS = ""
random.seed(7)
for _ in range(130):
    x = random.randint(0, 1599)
    y = random.randint(0, 899)
    s = random.choice([1,1,1,1,2,2,3])
    o = random.choice([.18,.25,.3,.4,.55,.7,.9])
    cls = "star big" if s >= 3 else "star"
    STARS += f'<span class="{cls}" style="left:{x}px;top:{y}px;width:{s}px;height:{s}px;opacity:{o}"></span>'

def page(name, body, extra_css=""):
    html = f"""<!DOCTYPE html><html lang="ru"><head><meta charset="utf-8">
<title>{name}</title><link rel="stylesheet" href="../style.css"><style>{extra_css}</style></head>
<body><div class="screen"><div class="bg"></div><div class="grid"></div>{STARS}{body}</div></body></html>"""
    (HTML / f"{name}.html").write_text(html, encoding="utf-8")
    subprocess.run(["chromium","--headless=new","--disable-gpu","--no-sandbox","--hide-scrollbars",
                    "--force-device-scale-factor=1",f"--window-size=1600,900",
                    f"--screenshot={MOCK / (name + '.png')}", f"file://{HTML / (name + '.html')}"],
                   stdout=subprocess.PIPE, stderr=subprocess.PIPE, check=False)
    print("mock:", name)

def top(kicker, title, timer=None, timer_label=None, progress=None, subtitle=None):
    prog = ""
    if progress:
        done, cur, total = progress
        prog = '<div class="progress">' + "".join(
            f'<i class="{"done" if i < done else ("current" if i == cur else "")}"></i>' for i in range(total)
        ) + '</div>'
    tim = ""
    if timer:
        tim = f'<div class="timerbox"><div class="timer">{timer}</div><div class="timer-label">{timer_label or ""}</div></div>'
    sub = f'<div class="subtitle">{subtitle}</div>' if subtitle else ""
    return f"""<div class="top"><div><div class="kicker">{kicker}</div>
    <div class="title">{title}</div>{sub}{prog}</div>{tim}</div>"""

# 1. Opening
opening = f"""
<div class="glow" style="width:620px;height:620px;left:980px;top:-120px;background:rgba(60,160,200,.20)"></div>
<div class="glow" style="width:520px;height:520px;left:-160px;top:560px;background:rgba(210,160,80,.12)"></div>
<div class="top" style="top:54px"><div><div class="kicker">ПРЯМОЙ ЭФИР · БОРТОВОЙ ЖУРНАЛ</div>
<div style="font:600 15px Noto Sans Mono;letter-spacing:.18em;color:#8fa4bf;margin-top:10px">10.12.2026 · 18:00</div></div>
<div style="text-align:right"><div class="kicker" style="color:#7ad8e8">СВЯЗЬ ОТКРЫТА</div>
<div style="font:400 14px Noto Sans;color:#7f90a8;margin-top:8px">канал 07 · сигнал чистый</div></div></div>
<div style="position:absolute;left:64px;top:180px;width:840px;z-index:3">
<div class="kicker" style="font-size:14px">ВНУТРИАКАДЕМИЧЕСКАЯ ОЛИМПИАДА · ПАТОФИЗИОЛОГИЯ</div>
<div style="font:700 104px/0.95 Montserrat;letter-spacing:-.045em;margin-top:20px">ЦАРЬ<br>ГОРЫ <span style="color:#e8b85c">2.0</span></div>
<div style="font:600 44px/1.1 Montserrat;letter-spacing:.16em;color:#e8b85c;margin-top:24px">ЭКСПЕДИЦИЯ ∞</div>
<div style="font:400 27px/1.45 Noto Sans;color:#c4d0e2;margin-top:28px;max-width:720px">Шесть экипажей. Пять этапов. Одна вершина.<br>Архив вскрыт. В каждой папке — своя ложь.</div>
<div style="display:flex;gap:14px;margin-top:34px"><div class="btn primary">НАЧАТЬ ЭКСПЕДИЦИЮ</div><div class="btn ghost">ПРАВИЛА</div></div>
</div>
<div style="position:absolute;left:1000px;top:150px;width:520px;height:520px;z-index:2">
<div style="position:absolute;inset:0;border:1px solid rgba(122,216,232,.22);border-radius:50%;box-shadow:0 0 80px rgba(60,160,200,.12) inset"></div>
<div style="position:absolute;inset:54px;border:1px solid rgba(232,184,92,.28);border-radius:50%"></div>
<div style="position:absolute;inset:116px;border:1px dashed rgba(122,216,232,.25);border-radius:50%"></div>
<div style="position:absolute;inset:178px;border:1px solid rgba(232,184,92,.35);border-radius:50%;background:radial-gradient(circle,rgba(232,184,92,.18),transparent 65%)"></div>
<div style="position:absolute;left:50%;top:50%;width:120px;height:120px;transform:translate(-50%,-50%);border-radius:50%;background:radial-gradient(circle at 40% 35%,#fff2c9,#e8b85c 35%,#8a5b18 70%,#2a1a05);box-shadow:0 0 60px rgba(232,184,92,.55)"></div>
<div style="position:absolute;left:50%;top:50%;width:8px;height:8px;transform:translate(-50%,-50%);border-radius:50%;background:#fff;box-shadow:0 0 18px #fff"></div>
<div style="position:absolute;left:50%;top:-18px;transform:translateX(-50%);font:600 12px Noto Sans Mono;letter-spacing:.2em;color:#7ad8e8">ORION</div>
<div style="position:absolute;right:-40px;top:46%;font:500 11px Noto Sans Mono;letter-spacing:.16em;color:#6d7c93;transform:rotate(90deg)">СЕКТОР ∞</div>
</div>
<div style="position:absolute;left:64px;right:64px;bottom:64px;z-index:4">
<div class="label" style="margin-bottom:14px">ЭКИПАЖИ НА БОРТУ</div>
<div style="display:grid;grid-template-columns:repeat(6,1fr);gap:12px">
<div class="chip"><div class="n">01</div><div class="t">ПУЛЬСАР</div></div>
<div class="chip"><div class="n">02</div><div class="t">КЛИНОК</div></div>
<div class="chip"><div class="n">03</div><div class="t">ВЕГА</div></div>
<div class="chip"><div class="n">04</div><div class="t">АРГО</div></div>
<div class="chip"><div class="n">05</div><div class="t">СИРИУС</div></div>
<div class="chip"><div class="n">06</div><div class="t">ОРИОН</div></div>
</div>
<div style="display:flex;justify-content:space-between;margin-top:18px"><div class="label">6 → 5 → 4 → 3 → 2 · ВЫБЫВАНИЕ ПОСЛЕ КАЖДОГО ЭТАПА</div><div class="label" style="color:#7ad8e8">ФИНАЛ · ДВЕ КОМАНДЫ</div></div>
</div>
"""
page("01_открытие", opening)

# 2. Case
case = f"""
<div class="glow" style="width:560px;height:560px;left:-160px;top:420px;background:rgba(210,160,80,.10)"></div>
<div class="glow" style="width:520px;height:420px;left:1080px;top:-120px;background:rgba(60,160,200,.12)"></div>
{top("ЭТАП 1 · КАРТОЧКА 05 / 08","ИСПРАВЛЕННОМУ ВЕРИТЬ","00:45","ДО КОНЦА КАРТОЧКИ",(4,4,8))}
<div class="panel corners" style="left:64px;top:172px;width:460px;height:604px;padding:14px">
<i></i><i></i><i></i><i></i>
<div style="position:relative;width:100%;height:548px;overflow:hidden;border-radius:12px;background:#0a0f18">
<img src="{NASONKIN}" style="width:100%;height:100%;object-fit:cover;display:block">
<div style="position:absolute;inset:0;box-shadow:inset 0 0 70px rgba(0,0,0,.55)"></div>
</div>
<div style="display:flex;justify-content:space-between;margin-top:12px;padding:0 4px"><div class="label">ПОРТРЕТ · ФОНД КАФЕДРЫ</div><div class="label" style="color:#e8b85c">05 / 08</div></div>
</div>
<div class="panel" style="left:560px;top:172px;width:976px;height:604px;padding:46px 56px">
<div class="label" style="color:#e8b85c">КАРТОЧКА · БИОГРАФИЯ УЧЁНОГО</div>
<div style="font:700 92px/0.95 Montserrat;letter-spacing:-.045em;margin-top:16px">НАСОНКИН</div>
<div style="font:400 24px Noto Sans;color:#b9c6d9;margin-top:10px">Олег Сергеевич · заведующий кафедрой 1988–1993</div>
<div style="height:1px;background:linear-gradient(90deg,#e8b85c66,transparent);margin:30px 0 26px"></div>
<div style="display:flex;flex-direction:column;gap:24px">
<div><div class="label">ВОИНСКОЕ ЗВАНИЕ</div><div class="value" style="font-size:30px">генерал-лейтенант медицинской службы</div></div>
<div><div class="label">ГОДЫ РУКОВОДСТВА КАФЕДРОЙ</div><div class="value mono" style="font-size:30px;color:#e8b85c">1988–1993</div></div>
<div><div class="label">ВКЛАД</div><div class="value" style="font-size:29px;max-width:780px">Доказал ошибочность нервно-рефлекторной теории травматического шока</div></div>
</div>
<div style="position:absolute;left:56px;right:56px;bottom:34px;display:flex;justify-content:space-between;align-items:center">
<div class="label" style="color:#e8b85c;font-size:13px">НА КАРТОЧКЕ ОДНА ОШИБКА · НАЙДИТЕ И ИСПРАВЬТЕ</div>
<div style="display:flex;gap:8px;align-items:center"><span class="label">СЛОЖНОСТЬ</span><span style="width:9px;height:9px;border-radius:50%;background:#e8b85c"></span><span style="width:9px;height:9px;border-radius:50%;background:#e8b85c"></span><span style="width:9px;height:9px;border-radius:50%;background:#e8b85c"></span></div>
</div>
</div>
<div style="position:absolute;left:64px;right:64px;top:808px;display:flex;align-items:center;justify-content:space-between">
<div style="display:flex;gap:12px"><div class="btn">1 · ПОДСКАЗКА</div><div class="btn">2 · ПОДСКАЗКА</div></div>
<div style="display:flex;align-items:center;gap:18px"><div class="label">ХОД</div><div style="font:700 20px Montserrat;color:#7ad8e8;letter-spacing:.08em">ЭКИПАЖ 2</div></div>
</div>
"""
page("02_дело", case)

# 3. Reveal
reveal = f"""
<div class="glow" style="width:560px;height:560px;left:-160px;top:420px;background:rgba(210,160,80,.10)"></div>
<div class="glow" style="width:520px;height:420px;left:1080px;top:-120px;background:rgba(200,80,70,.12)"></div>
{top("ЭТАП 1 · КАРТОЧКА 01 / 08","ИСПРАВЛЕННОМУ ВЕРИТЬ","00:00","ВРЕМЯ ВЫШЛО",(4,4,8))}
<div class="panel corners" style="left:64px;top:172px;width:430px;height:604px;padding:14px">
<i></i><i></i><i></i><i></i>
<div style="position:relative;width:100%;height:548px;overflow:hidden;border-radius:12px;background:#0a0f18">
<img src="{PAVLOV}" style="width:100%;height:100%;object-fit:cover;display:block">
<div style="position:absolute;inset:0;box-shadow:inset 0 0 70px rgba(0,0,0,.55)"></div>
</div>
<div style="display:flex;justify-content:space-between;margin-top:12px;padding:0 4px"><div class="label">ПОРТРЕТ · ФОНД КАФЕДРЫ</div><div class="label" style="color:#e8b85c">01 / 08</div></div>
</div>
<div class="panel" style="left:530px;top:172px;width:1006px;height:604px;padding:42px 54px">
<div class="label" style="color:#e8b85c">КАРТОЧКА · РАСКРЫТИЕ</div>
<div style="font:700 86px/0.95 Montserrat;letter-spacing:-.045em;margin-top:14px">ПАВЛОВ</div>
<div style="font:400 23px Noto Sans;color:#b9c6d9;margin-top:8px">Иван Петрович · 1849–1936</div>
<div style="height:1px;background:linear-gradient(90deg,#e8b85c66,transparent);margin:26px 0 22px"></div>
<div><div class="label">НАГРАДА</div>
<div style="font:400 28px/1.35 Noto Sans;margin-top:8px;color:#d9e2f0">Нобелевская премия по физиологии или медицине (1904) — за работы по физиологии <span style="color:#ef6b5b;text-decoration:line-through;text-decoration-thickness:3px;opacity:.9">высшей нервной деятельности</span></div>
<div style="font:600 24px Noto Sans;color:#ef6b5b;margin-top:8px">верно: за физиологию пищеварения</div></div>
<div style="margin-top:22px;padding:18px 22px;border-left:2px solid #8a6a2e;background:rgba(232,184,92,.055);border-radius:0 12px 12px 0">
<div class="label" style="color:#e8b85c">ПОЧЕМУ</div>
<div style="font:400 20px/1.45 Noto Sans;color:#c4d0e2;margin-top:8px">Нобелевский комитет отметил исследования пищеварительных желёз и механизмов отделения желудочного сока. Учение о высшей нервной деятельности — более поздний вклад, но премии за него не давали.</div>
</div>
</div>
<div style="position:absolute;left:1110px;top:700px;width:410px;height:86px;transform:rotate(-8deg);border:3px solid rgba(239,107,91,.75);border-radius:8px;display:flex;align-items:center;justify-content:center;box-shadow:0 0 30px rgba(239,107,91,.12);background:rgba(40,8,8,.18)">
<div style="font:700 22px Montserrat;letter-spacing:.12em;color:#ef6b5b;text-align:center;line-height:1.15">ИСПРАВЛЕННОМУ<br>ВЕРИТЬ</div></div>
"""
page("03_раскрытие", reveal)

# 4. Card
card = f"""
<div class="glow" style="width:700px;height:520px;left:450px;top:-160px;background:rgba(60,160,200,.12)"></div>
{top("КАРТОЧКА 10 · ИЗ 15","ГДЕ ЛОГИКА?","01:00","НА ОБСУЖДЕНИЕ",(9,9,15))}
<div style="position:absolute;left:70px;top:220px;width:22px;height:420px;display:flex;align-items:center;justify-content:center">
<div style="font:600 12px Noto Sans Mono;letter-spacing:.28em;color:#6d7c93;transform:rotate(-90deg);white-space:nowrap">СЕКТОР 10 · КЛИНИЧЕСКАЯ СЦЕНА</div></div>
<div class="panel corners" style="left:130px;top:150px;width:1200px;height:700px;padding:12px">
<i></i><i></i><i></i><i></i>
<div style="position:relative;width:100%;height:100%;overflow:hidden;border-radius:12px;background:#07101c">
<img src="{STAGE10}" style="width:100%;height:100%;object-fit:cover;display:block">
<div style="position:absolute;inset:0;box-shadow:inset 0 0 90px rgba(0,0,0,.55)"></div>
</div>
</div>
<div style="position:absolute;left:130px;right:130px;top:862px;display:flex;justify-content:space-between;align-items:center">
<div class="label" style="color:#e8b85c;font-size:14px">ЧТО ЗА ПРОЦЕСС? · ОТВЕТ УСТНО</div>
<div class="label">ДАННЫЕ УСЛОВНЫЕ · КЛЮЧ НЕ ПОКАЗЫВАТЬ</div>
</div>
"""
page("04_карточка", card)

# 5. Fifth extra
opts = [
    ("A","Гистамин"),("B","Брадикинин"),("C","Кортизол"),("D","Простагландин E2"),("E","Лейкотриен B4")
]
opt_html = ""
for i,(l,t) in enumerate(opts):
    y = 258 + i*102
    active = (l == "C")
    cls = "option active" if active else "option"
    opt_html += f'<div class="{cls}" style="top:{y}px"><div class="letter">{l}</div><div class="otext">{t}</div>{"<div class=check>✓</div>" if active else ""}</div>'
five = f"""
<div class="glow" style="width:620px;height:480px;left:980px;top:-120px;background:rgba(60,160,200,.12)"></div>
{top("ЭТАП 3 · ЗАДАНИЕ 07 / 20","ПЯТЫЙ ЛИШНИЙ","00:30","НА ЗАДАНИЕ",(6,6,20))}
<div style="position:absolute;left:80px;top:252px;width:54px;display:flex;flex-direction:column;align-items:center;gap:10px">
<div class="label" style="writing-mode:vertical-rl;transform:rotate(180deg);letter-spacing:.18em">ПРОГРЕСС</div>
<div style="display:flex;flex-direction:column;gap:4px">
{''.join(f'<i class="vp {"done" if i<6 else ("current" if i==6 else "")}"></i>' for i in range(20))}
</div>
<div class="label" style="font-size:10px;color:#e8b85c">07</div>
</div>
<div style="position:absolute;left:180px;top:172px;width:1240px">
<div class="kicker" style="font-size:14px">МЕДИАТОРЫ ОСТРОГО ВОСПАЛЕНИЯ</div>
<div style="font:600 40px Montserrat;letter-spacing:-.01em;margin-top:10px">Кто здесь лишний?</div>
</div>
{opt_html}
<div style="position:absolute;left:180px;bottom:72px;display:flex;gap:14px">
<div class="chip" style="width:292px"><div class="n">01</div><div class="t">ПУЛЬСАР</div><div class="s">12</div></div>
<div class="chip" style="width:292px"><div class="n">02</div><div class="t">КЛИНОК</div><div class="s">10</div></div>
<div class="chip" style="width:292px"><div class="n">03</div><div class="t">ВЕГА</div><div class="s">14</div></div>
<div class="chip" style="width:292px"><div class="n">04</div><div class="t">АРГО</div><div class="s">8</div></div>
</div>
<div style="position:absolute;left:80px;right:80px;bottom:34px;display:flex;justify-content:space-between"><div class="label">КАРТОЧКИ A–E · ОДНОВРЕМЕННО</div><div class="label" style="color:#7ad8e8">2 БАЛЛА + 1 ЗА ОБЪЯСНЕНИЕ</div></div>
"""
page("05_пятый_лишний", five, extra_css=r"""
.option{position:absolute;left:180px;width:1240px;height:86px;display:flex;align-items:center;gap:24px;padding:0 28px;border:1px solid rgba(93,128,170,.25);border-radius:14px;background:linear-gradient(180deg,rgba(12,22,40,.82),rgba(7,14,27,.72));}
.option .letter{width:44px;height:44px;border-radius:10px;display:flex;align-items:center;justify-content:center;font:700 24px Noto Sans Mono;color:#e8b85c;background:rgba(232,184,92,.08);border:1px solid rgba(232,184,92,.22);}
.option .otext{font:400 27px Noto Sans;color:#dbe4f2;}
.option.active{border-color:rgba(232,184,92,.8);background:linear-gradient(90deg,rgba(232,184,92,.18),rgba(232,184,92,.05));box-shadow:0 0 40px rgba(232,184,92,.10);}
.option.active .letter{background:#e8b85c;color:#1a1206;border-color:#e8b85c;}
.option.active .otext{color:#fff;font-weight:600;}
.option .check{margin-left:auto;font:700 28px Montserrat;color:#e8b85c;}
.vp{display:block;width:24px;height:16px;border-radius:3px;background:#1b2a40;}
.vp.done{background:#e8b85c;}
.vp.current{background:#e8b85c;box-shadow:0 0 12px rgba(232,184,92,.75);}
""")

# 6. Sea battle
def field(name, score, active=False, cells=None):
    if cells is None: cells = {}
    bg = "border-color:rgba(232,184,92,.85);box-shadow:0 0 40px rgba(232,184,92,.10)" if active else ""
    out = f'<div class="fieldpanel" style="{bg}"><div class="fhead"><div><div class="fname">{name}</div><div class="fsub">ПОЛЕ 5×5 · ФЛОТ СКРЫТ</div></div><div class="fscore">{score}</div></div><div class="fgrid">'
    for r in range(1,6):
        for c in range(1,6):
            st = cells.get((r,c),"closed")
            symbol = {"hit":"✕","miss":"·","diverted":"○","closed":""}[st]
            out += f'<div class="cell {st}">{symbol}</div>'
    out += '</div></div>'
    return out

cells1 = {(1,1):"miss",(1,5):"miss",(2,3):"hit",(3,3):"hit",(4,2):"miss",(5,4):"diverted"}
cells2 = {(1,2):"miss",(2,2):"miss",(3,2):"hit",(4,4):"miss",(5,1):"miss"}
cells3 = {(1,4):"miss",(2,4):"hit",(3,4):"hit",(3,5):"hit",(4,1):"miss",(5,3):"miss"}
sea = f"""
<div class="glow" style="width:700px;height:500px;left:500px;top:-160px;background:rgba(60,160,200,.12)"></div>
{top("ЭТАП 4 · ХОД: ЭКИПАЖ 2","МОРСКОЙ БОЙ","12:34","ДО КОНЦА ЭТАПА",(1,1,3), "3 поля · 12 дуэлей · не больше 3 выстрелов подряд")}
<div style="position:absolute;left:64px;top:190px;display:flex;gap:24px">
{field("ЭКИПАЖ 1","14",False,cells1)}
{field("ЭКИПАЖ 2","11",True,cells2)}
{field("ЭКИПАЖ 3","9",False,cells3)}
</div>
<div class="panel" style="left:1224px;top:190px;width:312px;height:604px;padding:26px 24px">
<div class="label" style="color:#e8b85c">ДУЭЛЬ ЗА КОРАБЛЬ</div>
<div style="font:700 26px Montserrat;margin-top:8px">КРЕЙСЕР</div>
<div style="font:400 15px Noto Sans;color:#9aa8bf;margin-top:4px">2 палубы · 2 балла</div>
<div style="height:1px;background:linear-gradient(90deg,#e8b85c66,transparent);margin:18px 0"></div>
<div class="label">ВОПРОС ЗАЩИЩАЮЩЕМУСЯ</div>
<div style="font:400 19px/1.4 Noto Sans;color:#dbe4f2;margin-top:8px">Схема патогенеза. Заполните пропуски: травма → [1] → централизация → [2] → [3].</div>
<div style="margin-top:18px;display:flex;align-items:baseline;gap:10px"><div style="font:700 54px Noto Sans Mono;color:#e8b85c">00:30</div><div class="label">СЕКУНД</div></div>
<div style="margin-top:18px" class="btn primary">ОТВЕТ УСТНО</div>
<div style="height:1px;background:linear-gradient(90deg,#e8b85c66,transparent);margin:22px 0"></div>
<div class="label">ПОСЛЕ ОТВЕТА</div>
<div style="font:400 15px/1.5 Noto Sans;color:#9aa8bf;margin-top:8px">Верно — корабль отведён, +1 защите, ход переходит.<br>Неверно — корабль потоплен, атакующий стреляет ещё раз.</div>
</div>
<div style="position:absolute;left:64px;right:64px;bottom:48px;display:flex;justify-content:space-between;align-items:center">
<div style="display:flex;gap:26px"><div class="legend"><i class="lg closed"></i>ЗАКРЫТА</div><div class="legend"><i class="lg hit"></i>ПОПАДАНИЕ</div><div class="legend"><i class="lg miss"></i>ПРОМАХ</div><div class="legend"><i class="lg diverted"></i>ОТВЕДЕНО</div></div>
<div class="label" style="color:#7ad8e8">12 ДУЭЛЕЙ · 3 ВИДЕО, 3 СХЕМЫ, 3 ТЕСТА, 3 ОТКРЫТЫХ · ОСТАЛЬНЫЕ 12 — РЕЗЕРВ</div>
</div>
"""
page("06_поле", sea, extra_css=r"""
.fieldpanel{width:360px;height:424px;border:1px solid rgba(93,128,170,.25);border-radius:16px;background:linear-gradient(180deg,rgba(12,22,40,.86),rgba(7,14,27,.76));padding:16px;}
.fhead{display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:12px;}
.fname{font:700 19px Montserrat;letter-spacing:.04em;}
.fsub{font:500 10px Noto Sans Mono;letter-spacing:.14em;color:#6d7c93;margin-top:4px;}
.fscore{font:700 30px Noto Sans Mono;color:#e8b85c;}
.fgrid{display:grid;grid-template-columns:repeat(5,1fr);grid-template-rows:repeat(5,1fr);gap:5px;height:324px;}
.cell{border:1px solid rgba(93,128,170,.28);border-radius:8px;background:rgba(7,14,27,.78);display:flex;align-items:center;justify-content:center;font:700 18px Noto Sans Mono;color:#7ad8e8;}
.cell.hit{background:rgba(232,184,92,.18);border-color:rgba(232,184,92,.85);color:#f7d792;box-shadow:0 0 14px rgba(232,184,92,.18) inset;}
.cell.miss{color:#58708c;}
.cell.diverted{background:rgba(111,211,154,.10);border-color:rgba(111,211,154,.55);color:#6fd39a;}
.legend{display:flex;align-items:center;gap:10px;font:500 12px Noto Sans Mono;letter-spacing:.12em;color:#8fa0b8;}
.lg{width:18px;height:18px;border-radius:5px;border:1px solid rgba(93,128,170,.35);display:inline-block;}
.lg.hit{background:rgba(232,184,92,.2);border-color:#e8b85c;}
.lg.miss{background:rgba(7,14,27,.8);}
.lg.diverted{background:rgba(111,211,154,.12);border-color:#6fd39a;}
""")

# 7. Final case
labs = [("Hb","72","г/л"),("Тромбоциты","85","×10⁹/л"),("Фибриноген","1,1","г/л"),("МНО","1,7",""),
        ("D-димер","8","мг/л"),("Лактат","6,5","ммоль/л"),("pH","7,22",""),("BE","−9","ммоль/л"),
        ("Калий","6,0","ммоль/л"),("Креатинин","190","мкмоль/л"),("КФК","6000","Ед/л"),("Ca²⁺ ион.","0,95","ммоль/л")]
lab_html = ""
for i,(n,v,u) in enumerate(labs):
    x = 24 + (i%4)*216; y = 58 + (i//4)*76
    lab_html += f'<div style="position:absolute;left:{x}px;top:{y}px;width:200px"><div class="label" style="font-size:10px">{n}</div><div style="font:700 26px Noto Sans Mono;color:#e8c47a;margin-top:2px">{v} <span style="font:400 11px Noto Sans;color:#6d7c93">{u}</span></div></div>'
sectors = [("01","ОГОНЬ","СИНДРОМ"),("02","НАСОС","ГЕМОДИНАМИКА"),("03","КРОВЬ","КОАГУЛОПАТИЯ"),("04","ПОЧКИ","РАБДОМИОЛИЗ"),("05","ДЫХАНИЕ","ГИПОКСЕМИЯ"),("06","ТАКТИКА","DAMAGE CONTROL")]
sec_html = ""
for i,(n,t,s) in enumerate(sectors):
    x = 24 + (i%3)*296; y = 24 + (i//3)*132
    active = (i==2)
    cls = "sector active" if active else "sector"
    sec_html += f'<div class="{cls}" style="left:{x}px;top:{y}px"><div class="sn">{n}</div><div><div class="st">{t}</div><div class="ss">{s}</div></div><div class="sarrow">›</div></div>'
final = f"""
<div class="glow" style="width:680px;height:520px;left:900px;top:-140px;background:rgba(200,80,70,.10)"></div>
<div class="glow" style="width:520px;height:420px;left:-120px;top:520px;background:rgba(60,160,200,.12)"></div>
{top("ФИНАЛ · СЧЁТ С НУЛЯ","ПОСЛЕДНИЙ СЕКТОР","01:00","НА СЕКТОР",(0,0,6),"2 экипажа · 6 секторов · ставка до 3")}
<div class="panel" style="left:64px;top:170px;width:520px;height:612px;padding:34px 34px">
<div class="label" style="color:#ef6b5b">КЛИНИЧЕСКИЙ КЕЙС · 01</div>
<div style="font:700 40px/1.05 Montserrat;margin-top:10px">БОЕЦ<br><span style="color:#e8b85c">24 ГОДА</span></div>
<div style="font:400 17px/1.4 Noto Sans;color:#b9c6d9;margin-top:12px">Мино-взрывная травма. Доставлен через 40 минут. Множественные осколочные ранения, закрытая травма груди, контузия.</div>
<div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:22px">
<div class="vital"><div class="label">АД</div><div class="vv">80/50</div></div>
<div class="vital"><div class="label">ЧСС</div><div class="vv">130</div></div>
<div class="vital"><div class="label">SpO₂</div><div class="vv">92<span>%</span></div></div>
<div class="vital"><div class="label">ТЕМП.</div><div class="vv red">35,2</div></div>
</div>
<div style="margin-top:18px;padding:14px 16px;border:1px solid rgba(239,107,91,.25);border-radius:12px;background:rgba(239,107,91,.06)">
<div class="label" style="color:#ef6b5b">КРАСНЫЙ ФЛАГ</div>
<div style="font:600 16px/1.4 Noto Sans;color:#ffd3cc;margin-top:4px">Моча тёмная · 20 мл за 2 часа · сознание спутанное</div>
</div>
<div style="position:absolute;left:34px;right:34px;bottom:28px;display:flex;justify-content:space-between"><div class="label">GCS 13</div><div class="label">40 МИН</div><div class="label">ЖГУТ</div></div>
</div>
<div class="panel" style="left:620px;top:170px;width:916px;height:300px;padding:24px 28px">
<div class="label" style="color:#e8b85c">ЛАБОРАТОРИЯ · ДАННЫЕ НА ЭКРАНЕ</div>
{lab_html}
</div>
<div class="panel" style="left:620px;top:492px;width:916px;height:290px;padding:22px 24px">
<div class="label" style="color:#e8b85c">СЕКТОРА · ВЫБОР ЭКИПАЖА</div>
{sec_html}
</div>
<div style="position:absolute;left:64px;right:64px;bottom:44px;display:flex;justify-content:space-between;align-items:center">
<div style="display:flex;gap:14px"><div class="chip" style="width:280px"><div class="n">01</div><div class="t">ПУЛЬСАР</div><div class="s">12</div></div><div class="chip" style="width:280px"><div class="n">04</div><div class="t">АРГО</div><div class="s">9</div></div></div>
<div class="label" style="color:#7ad8e8">ПОБЕДИТЕЛЬ — ПО СУММЕ ФИНАЛА</div>
</div>
"""
page("07_финал", final, extra_css=r"""
.vital{padding:10px 12px;border:1px solid rgba(93,128,170,.22);border-radius:10px;background:rgba(7,14,27,.55);}
.vital .vv{font:700 30px Noto Sans Mono;color:#e8c47a;margin-top:2px;}
.vital .vv span{font:400 14px Noto Sans;color:#9aa8bf;}
.vital .vv.red{color:#ef6b5b;}
.sector{position:absolute;width:280px;height:112px;display:flex;align-items:center;gap:12px;padding:12px 14px;border:1px solid rgba(93,128,170,.22);border-radius:12px;background:rgba(7,14,27,.55);}
.sector .sn{font:700 16px Noto Sans Mono;color:#6d7c93;}
.sector .st{font:700 16px Montserrat;letter-spacing:.04em;}
.sector .ss{font:500 9px Noto Sans Mono;letter-spacing:.10em;color:#6d7c93;margin-top:3px;}
.sector .sarrow{margin-left:auto;font:700 22px Montserrat;color:#3e5870;}
.sector.active{border-color:rgba(232,184,92,.8);background:linear-gradient(90deg,rgba(232,184,92,.16),rgba(232,184,92,.04));box-shadow:0 0 30px rgba(232,184,92,.10);}
.sector.active .sn,.sector.active .st{color:#f7d792;}
.sector.active .sarrow{color:#e8b85c;}
""")

# 8. Scoreboard
rows = [("01","ПУЛЬСАР","18","51",100),("02","КЛИНОК","16","47",92),("03","ВЕГА","15","44",86),("04","АРГО","9","31",60),("05","СИРИУС","8","24",47),("06","ОРИОН","7","19",37)]
row_html = ""
for i,(n,name,st,total,bar) in enumerate(rows):
    y = 178 + i*94
    elim = (i==5)
    old = (i==4)
    cls = "row elim" if elim else ("row old" if old else "row")
    note = "ПОКИДАЕТ ЭКСПЕДИЦИЮ" if elim else ("ВЫБЫЛ РАНЕЕ" if old else "")
    row_html += f'''<div class="{cls}" style="top:{y}px">
<div class="rank">{n}</div><div class="rname">{name}</div>
<div class="rstage"><span class="label">ЭТАП</span><b>{st}</b></div>
<div class="rtotal"><b>{total}</b><span class="label">ВСЕГО</span></div>
<div class="rbar"><i style="width:{bar}%"></i></div>
<div class="rnote">{note}</div></div>'''
score = f"""
<div class="glow" style="width:700px;height:520px;left:760px;top:-160px;background:rgba(60,160,200,.12)"></div>
{top("ИТОГИ ЭТАПА 3","ТАБЛО ЭКИПАЖЕЙ",None,None,None, "3 экипажа продолжают путь · один покидает экспедицию")}
<div style="position:absolute;right:64px;top:60px;font:700 220px Montserrat;color:rgba(122,216,232,.045);line-height:1">03</div>
{row_html}
<div style="position:absolute;left:100px;right:100px;bottom:64px;display:flex;justify-content:space-between;align-items:center">
<div><div class="label" style="color:#e8b85c">СЛЕДУЮЩИЙ ЭТАП</div><div style="font:700 28px Montserrat;margin-top:4px">МОРСКОЙ БОЙ · 3 ПОЛЯ · 12 ДУЭЛЕЙ</div></div>
<div class="btn primary">ПРОДОЛЖИТЬ</div>
</div>
"""
page("08_табло", score, extra_css=r"""
.row{position:absolute;left:100px;width:1400px;height:82px;display:flex;align-items:center;gap:26px;padding:0 28px;border:1px solid rgba(93,128,170,.18);border-radius:14px;background:linear-gradient(90deg,rgba(12,22,40,.78),rgba(7,14,27,.55));}
.row.elim{border-color:rgba(239,107,91,.38);background:linear-gradient(90deg,rgba(60,14,14,.38),rgba(20,7,10,.5));}
.row.old{opacity:.55;filter:saturate(.4);}
.row.old .rname,.row.old .rank{color:#8b96a8;}
.rank{width:48px;font:700 24px Noto Sans Mono;color:#6d7c93;}
.rname{width:300px;font:700 25px Montserrat;letter-spacing:.04em;}
.rstage{width:130px;display:flex;align-items:baseline;gap:10px;}
.rstage b{font:700 26px Noto Sans Mono;color:#e8b85c;}
.rtotal{width:170px;display:flex;align-items:baseline;gap:10px;}
.rtotal b{font:700 34px Noto Sans Mono;color:#eef3fb;}
.rbar{flex:1;height:8px;background:rgba(93,128,170,.18);border-radius:99px;overflow:hidden;}
.rbar i{display:block;height:100%;background:linear-gradient(90deg,#8a6a2e,#e8b85c);border-radius:99px;}
.rnote{width:230px;text-align:right;font:600 11px Noto Sans Mono;letter-spacing:.12em;color:#ef6b5b;}
.row.elim .rname,.row.elim .rank{color:#ef6b5b;}
.row.elim .rbar i{background:linear-gradient(90deg,#6b2a26,#ef6b5b);}
""")

(OUT / "style.css").write_text(CSS, encoding="utf-8")
print("done")
