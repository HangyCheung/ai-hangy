#!/usr/bin/env python3
"""Build the four standalone delivery modules. Requires Pillow and Android SDK tools."""
import argparse
import base64
import hashlib
import json
import mimetypes
import re
import shutil
import subprocess
import tempfile
import zipfile
from pathlib import Path
from xml.sax.saxutils import escape

from PIL import Image, ImageDraw, ImageFilter

APP = Path(__file__).resolve().parents[1]
TEMPLATES = APP / "scripts/startup-detail-delivery"
PUBLIC = APP / "public/device-preview"
FIGMA = "https://www.figma.com/design/JakQ1Sd8r5p7GmDxsX2CyR/Android-3.0"
VERSION = "1.0.0"
NS = 'xmlns:android="http://schemas.android.com/apk/res/android"'
MATCH = 'android:layout_width="match_parent" android:layout_height="match_parent"'
WRAP = 'android:layout_width="match_parent" android:layout_height="wrap_content"'
SOURCES = ("src/device-preview.jsx", "src/device-preview.css", "src/device-preview-page.css",
           "src/layout-rules.js", "src/screens/bands.js", "generated/tokens.css")
MODS = {
    "install_essentials": ("装机必备", "为您精心挑选的国民应用",
        ["2263:47172","2263:47834","2263:49458","2263:47823","2263:48614","2263:49469"],
        "头图 152dp；Phone 4 列、两组各 12 个；Pad 横竖屏 6 列、一组 24 个。"),
    "welcome_return": ("好久不见", "这些是你可能错过的精选应用",
        ["6688:253901","6688:254308","6688:254258"],
        "头图 152dp；两组各 12 个应用、每组前 4 个固定勾选；Phone／Pad 竖／Pad 横为 4／6／12 列。"),
    "detail_notice": ("新功能提醒", "收藏、分享、意见反馈搬到这里了",
        ["6404:120133","6664:237617","6675:240274","6667:238210"],
        "以「更多」按钮实测边界挖孔，圆孔和白虚线同轴；卡宽 258dp，常规文字规格下约高 137dp。浅色 20%、深色 70%。"),
    "livelink": ("LiveLink", "超值活动：无畏契约周年庆送好礼，赢VP点券&拯救者平板",
        ["6682:247958"],
        "仅详情 Tab；Phone 328dp，Pad 按 30dp 屏边距铺满；卡高 70dp，圆角 16dp，上下留 8dp，插画 90×70dp；文案最多两行。"),
}

TOKEN_CSS = (APP / "generated/tokens.css").read_text()
DECLS = [dict(re.findall(r"(--[\w-]+):\s*([^;]+);", x)) for x in TOKEN_CSS.split('[data-theme="dark"]',1)]
BASIC = "--color-ui-basic-"
ADV = "--color-ui-advanced-"
ANDROID = "--android-"
BASE_COLORS = {"base":BASIC+"bg-base-1","text_main":BASIC+"text-1","green":"--color-functional-green-6",
               "accent_text":"--color-on-accent-default","fill":BASIC+"fill-element-2",
               "fill_active":BASIC+"fill-element-3"}
STARTUP_COLORS = {**BASE_COLORS,"text_sub":BASIC+"text-2","list_card":ADV+"fill-list-item-card",
    "line":BASIC+"line-4","green_active":"--color-functional-green-7","hero_blue":"--color-functional-blue-6",
    "hero_pale":"--color-functional-blue-1", **{f"fade_{x}":ADV+f"gradient-scroll-overlay-s{i}"
    for i,x in enumerate(("start","mid","end"),1)}}
NOTICE_COLORS = {"text_main":BASE_COLORS["text_main"],"accent_text":BASE_COLORS["accent_text"],
    "green":BASE_COLORS["green"],"green_active":"--color-functional-green-7","card":BASIC+"bg-base-3"}

def run(*args, **kw):
    return subprocess.check_output([str(a) for a in args], text=True, stderr=subprocess.STDOUT, **kw)

def fill(template, **values):
    for k,v in values.items():
        template=template.replace(f"@@{k}@@", str(v))
    return template

def data_url(data, suffix):
    mime=mimetypes.guess_type("asset"+suffix)[0]
    return f"data:{mime};base64,"+base64.b64encode(data).decode()

def svg_path(path):
    return re.search(r'\bd="([^"]+)"',path.read_text())[1]

def android_color(css):
    return "#"+css[7:9]+css[1:7] if len(css)==9 else css

def xml(body):
    return '<?xml version="1.0" encoding="utf-8"?>\n'+body+'\n'

def export_module(out, slug, original_live_art):
    name, subtitle, nodes, rule = MODS[slug]
    code, group = "v2_"+slug, "V2-"+name
    pkg = "com.lenovo.delivery."+slug.replace("_","")
    start = slug in ("install_essentials","welcome_return")
    returning, live, notice = slug=="welcome_return", slug=="livelink", slug=="detail_notice"
    original_sources = [APP / f for f in SOURCES]

    def put(path, value):
        target=out/path
        target.parent.mkdir(parents=True,exist_ok=True)
        if isinstance(value,bytes): target.write_bytes(value)
        else: target.write_text(value,encoding="utf-8")

    def md(path, title, body):
        put(path,f"# {title}\n\ngroup_type_code: {code}\n\ngroup_type_name: {group}\n\n{body}\n")

    def resource(path, body):
        put(f"android/res/{path}.xml",xml(body))

    def bitmap(src, target, size):
        from io import BytesIO
        with Image.open(src) as image:
            if image.size == size:
                data=src.read_bytes()
            else:
                buf=BytesIO()
                image.resize(size,Image.Resampling.LANCZOS).save(buf,"PNG")
                data=buf.getvalue()
                target=Path(target).stem+".png"
        put("android/res/drawable-xxhdpi/"+target,data)
        return data_url(data,Path(target).suffix)

    def vector(target,w,h,vw,vh,path):
        resource(f"drawable/{target}",f'''<vector {NS} android:width="{w}dp" android:height="{h}dp"
    android:viewportWidth="{vw}" android:viewportHeight="{vh}">
    <path android:fillColor="#FFFFFF" android:pathData="{path}"/>
</vector>''')

    config={"title":name,"subtitle":subtitle,"notice":notice,"live":live,"returning":returning,
            "states":name if notice or live else ""}
    java=""
    native_tokens={}
    if start:
        native_tokens=STARTUP_COLORS
        light=PUBLIC/"install-hero-light-3x.png"
        art=PUBLIC/("welcome-return/hero-3x.png" if returning else "install-hero-cards-3x.png")
        config["light"]=bitmap(light,"hero_light.png",(1080,456))
        config["art"]=bitmap(art,"hero_art.png",(252,426) if returning else (477,261))
        original_sources += [light,art]
        if returning:
            returning_data=(APP/"src/screens/bands.js").read_text()
            names=json.loads(re.search(r"const RETURNING_APPS = (\[.*?\]);",returning_data)[1])
            apps=[(n,PUBLIC/f"welcome-return/app-{i}-3x.jpg") for i,n in enumerate(names,1)]
            check=APP/"public/icons/figma/checkbox/oic_checkmark_thick_bold.svg"
            shadow=PUBLIC/"welcome-return/shadow.svg"
            original_sources += [check,shadow]
            config["check"]=data_url(check.read_bytes(),".svg")
            config["shadow"]=data_url(shadow.read_bytes(),".svg")
            vector("checked",12,12,"9.96973","6.62291",svg_path(check))
            # Reproduce the SVG polygon, linear alpha ramp, and 7dp Gaussian blur at 3x.
            from io import BytesIO
            w,h=386,198
            polygon=Image.new("L",(w,h))
            ImageDraw.Draw(polygon).polygon([(x*3,y*3) for x,y in [(69,52),(14,20),(58,14),(114.5,29.5)]],fill=255)
            pixels=polygon.load()
            for y in range(h):
                for x in range(w):
                    if pixels[x,y]:
                        t=((x/3-43)*44.5+(y/3-17.5)*25)/(44.5**2+25**2)
                        pixels[x,y]=round(255*(1-min(1,max(0,t))))
            shadow_img=Image.new("RGBA",(w,h),(146,196,255,0))
            shadow_img.putalpha(polygon.filter(ImageFilter.GaussianBlur(21)))
            buf=BytesIO();shadow_img.save(buf,"PNG")
            put("android/res/drawable-xxhdpi/hero_shadow.png",buf.getvalue())
        else:
            data=APP/"generated/device-preview/data/apps.json"
            original_sources.append(data)
            apps=[(item["name"],APP/item["iconLocal"].lstrip("/")) for item in json.loads(data.read_text())["apps"][:24]]
        original_sources += [path for _,path in apps]
        size=150 if returning else 168
        config["apps"]=[(n,bitmap(p,f"app_{i}{p.suffix}",(size,size))) for i,(n,p) in enumerate(apps,1)]
        check_code='''View check = index < 4 ? new ImageView(c) : new View(c);
                    GradientDrawable chip = rounded(index < 4 ? color(R.color.green) : color(R.color.unchecked),dp(999));
                    if(index >= 4) chip.setStroke(dp(2),color(R.color.accent_text));
                    check.setBackground(chip);
                    if(index < 4) {
                        ImageView marker=(ImageView)check;
                        marker.setImageResource(R.drawable.checked);
                        marker.setScaleType(ImageView.ScaleType.FIT_CENTER);
                        marker.setPadding(dp(3),dp(3),dp(3),dp(3));
                    }
                    imageBox.addView(check,at(18,18,Gravity.TOP|Gravity.RIGHT,-1,-2));'''
        app_action='''Button install = new Button(c,null,android.R.attr.borderlessButtonStyle);
                    install.setAllCaps(false); install.setText("安装"); install.setTextSize(14);
                    install.setTextColor(color(R.color.green)); install.setPadding(0,0,0,0);
                    install.setBackgroundTintList(null); install.setBackground(rounded(color(R.color.fill),dp(999)));
                    LinearLayout.LayoutParams actionAt = new LinearLayout.LayoutParams(dp(66),dp(32));
                    actionAt.topMargin = dp(12); item.addView(install,actionAt);
                    install.setOnClickListener(v -> { if (onAppInstall != null) onAppInstall.accept(NAMES[start+index]); });'''
        java=fill((TEMPLATES/"Startup.java").read_text(),PACKAGE=pkg,RETURNING=str(returning).lower(),
            NAMES=", ".join(json.dumps(n,ensure_ascii=False) for n,_ in apps),
            ICONS=", ".join(f"R.drawable.app_{i}" for i in range(1,len(apps)+1)),
            CHECK=check_code if returning else "",
            APP_CALLBACK_FIELD="" if returning else "private final java.util.function.Consumer<String> onAppInstall;",
            APP_PARAM="" if returning else ", java.util.function.Consumer<String> onAppInstall",
            APP_ASSIGN="" if returning else "this.onAppInstall=onAppInstall;",
            APP_ARG="" if returning else ", onAppInstall",APP_ACTION="" if returning else app_action,
            SHADOW_FIELD="final Drawable shadow = c.getDrawable(R.drawable.hero_shadow);" if returning else "",
            SHADOW_DRAW=("shadow.setBounds(x+dp(25),y+dp(109.5f),x+dp(153.5f),y+dp(175.5f)); shadow.draw(canvas);"
                         if returning else ""))
        put(f"android/java/{pkg.replace('.','/')}/Startup.java",java)
    elif notice:
        native_tokens=NOTICE_COLORS
        line=PUBLIC/"detail-notice-line.svg"
        original_sources.append(line)
        config["line"]=data_url(line.read_bytes(),".svg")
        java=fill((TEMPLATES/"DetailNotice.java").read_text(),PACKAGE=pkg)
        put(f"android/java/{pkg.replace('.','/')}/DetailNotice.java",java)
    else:
        asset=original_live_art
        arrow=PUBLIC/"livelink-chevron.svg"
        config["art"]=bitmap(asset,"banner_art.png",(270,210))
        config["arrow"]=data_url(arrow.read_bytes(),".svg")
        config["copy"]=subtitle
        original_sources += [asset,arrow]
        vector("banner_arrow",16,16,16,16,svg_path(arrow))

    docs_entry=f"lenovo_{code}"
    dependencies=["lenovo_list_section_title_bar",docs_entry+"_content"]
    label=f"group_type_code: {code} | group_type_name: {group}"
    note=f"""<!-- {label}
    关键词：{name}、真机预览、Android 交付
    标题、卡片、尺寸与适配：{rule}
    露边规则：无横向侧滑轨道。
    Figma：{", ".join(nodes)}；维护：docs/IMPLEMENTATION.md。
    入口：{docs_entry}；依赖：{", ".join(dependencies)}。
    Android XML 还原：docs/XML_RESTORATION.md。
-->"""
    def include(i):
        return f'<include layout="@layout/{dependencies[i]}"/>'

    if start:
        entry=f'''<FrameLayout {NS} {MATCH}>
    <ScrollView {MATCH} android:id="@+id/delivery_scroll" android:scrollbars="none">
        <LinearLayout {WRAP} android:orientation="vertical">
            {include(0)}
            {include(1)}
        </LinearLayout>
    </ScrollView>
</FrameLayout>'''
        header=f'<FrameLayout {NS} {WRAP} android:id="@+id/delivery_title"/>'
        content=f'<LinearLayout {NS} {WRAP} android:id="@+id/delivery_content" android:orientation="vertical"/>'
    elif notice:
        entry=f'''<FrameLayout {NS} {MATCH}>
    {include(0)}
    {include(1)}
</FrameLayout>'''
        header=f'''<FrameLayout {NS} {WRAP}>
    <ImageButton android:id="@+id/delivery_more" android:layout_width="40dp" android:layout_height="40dp"
        android:layout_gravity="right|top" android:layout_marginRight="@dimen/screen_margin" android:layout_marginTop="16dp"
        android:src="@drawable/notice_more" android:background="@drawable/notice_more_bg"
        android:contentDescription="@string/more"/>
</FrameLayout>'''
        content=f'<FrameLayout {NS} {WRAP} android:layout_height="0dp"/>'.replace(WRAP,'android:layout_width="match_parent"')
        resource("drawable/notice_more",f'''<vector {NS} android:width="22dp" android:height="22dp" android:viewportWidth="22" android:viewportHeight="22">
    <path android:fillColor="@color/text_main" android:pathData="M9.5,5a1.5,1.5 0,1 0,3,0a1.5,1.5 0,1 0,-3,0 M9.5,11a1.5,1.5 0,1 0,3,0a1.5,1.5 0,1 0,-3,0 M9.5,17a1.5,1.5 0,1 0,3,0a1.5,1.5 0,1 0,-3,0"/>
</vector>''')
        resource("drawable/notice_more_bg",f'<shape {NS} android:shape="oval"><solid android:color="@color/fill"/></shape>')
        native_tokens={**native_tokens,"fill":BASE_COLORS["fill"]}
    else:
        entry=f'''<LinearLayout {NS} {WRAP} android:orientation="vertical">
    {include(0)}
    {include(1)}
</LinearLayout>'''
        header=f'<FrameLayout {NS} android:layout_width="match_parent" android:layout_height="0dp"/>'
        content=f'''<FrameLayout {NS} {WRAP} android:paddingLeft="@dimen/screen_margin"
    android:paddingRight="@dimen/screen_margin" android:paddingTop="8dp" android:paddingBottom="8dp">
    <LinearLayout android:layout_width="match_parent" android:layout_height="70dp"
        android:gravity="center_vertical" android:background="@drawable/banner_bg" android:clipToOutline="true">
        <ImageView android:layout_width="90dp" android:layout_height="70dp" android:src="@drawable/banner_art"
            android:scaleType="fitXY" android:importantForAccessibility="no"/>
        <TextView android:layout_width="0dp" android:layout_height="wrap_content" android:layout_weight="1"
            android:layout_marginLeft="8dp" android:layout_marginRight="8dp"
            android:text="@string/module_subtitle" android:textSize="14sp" android:lineHeight="18sp"
            android:fontFamily="sans-serif-medium" android:textColor="#FFFFFF" android:maxLines="2"
            android:ellipsize="end" android:includeFontPadding="false"/>
        <ImageView android:layout_width="24dp" android:layout_height="24dp" android:layout_marginLeft="8dp"
            android:layout_marginRight="16dp" android:src="@drawable/banner_arrow" android:scaleType="center"
            android:background="@drawable/banner_arrow_bg" android:importantForAccessibility="no"/>
    </LinearLayout>
</FrameLayout>'''
        resource("drawable/banner_bg",f'<shape {NS}><solid android:color="#15205E"/><corners android:radius="16dp"/></shape>')
        resource("drawable/banner_arrow_bg",f'<shape {NS} android:shape="oval"><solid android:color="#33FFFFFF"/></shape>')

    for qualifier in ("layout","layout-sw600dp","layout-sw600dp-land"):
        resource(f"{qualifier}/{docs_entry}",note+"\n"+entry)
    resource(f"layout/{dependencies[0]}",header)
    resource(f"layout/{dependencies[1]}",content)

    layout_variants={}
    for i, qualifier in enumerate(("values","values-sw600dp","values-sw600dp-land")):
        tokens=DECLS[0]
        tier="phone" if i==0 else "pad"
        def t(key): return tokens[ANDROID+key].replace("px","dp")
        values={"screen_margin":t(f"spacing-screen-margin-{tier}")}
        ints={}
        if start:
            values.update(hero_height="152dp",copy_x="24dp" if i==0 else "40dp",
                copy_y="60dp" if i==0 or (i==2 and returning) else "56dp",
                art_right=(["35dp","55.5dp","55dp"][i] if returning else t("size-12")),
                group_margin=t(f"spacing-app-group-padding-{tier}"),group_gap=t(f"spacing-list-item-gap-{tier}"),
                heading_margin=values["screen_margin"], grid_padding=t(f"spacing-app-grid-padding-{tier}"),
                grid_gap=t(f"spacing-app-item-padding-{tier}"),radius_card=t("r-l1"),
                radius_icon=t("r-m2" if returning else "r-m3"),button_height=t("h-l1"))
            ints={"app_columns":([4,6,12] if returning else [4,6,6])[i],"hero_angle":[171671,176231,177642][i]}
        resource(f"{qualifier}/geometry","<resources>\n"+
            "".join(f'    <dimen name="{k}">{v}</dimen>\n' for k,v in values.items())+
            "".join(f'    <integer name="{k}">{v}</integer>\n' for k,v in ints.items())+"</resources>")
        layout_variants[qualifier]={**values,**ints}
    resource("values/strings",f'''<resources>
    <string name="module_title">{escape(name)}</string>
    <string name="module_subtitle">{escape(subtitle)}</string>
    {"<string name='more'>更多</string>" if notice else ""}
</resources>''')

    if native_tokens:
        for i, q in enumerate(("values","values-night")):
            colors={k:android_color(DECLS[i][v]) for k,v in native_tokens.items()}
            if returning: colors["unchecked"]="#FFCCCCCC"
            if notice: colors.update(scrim="#33000000" if i==0 else "#B3000000",connector="#FAFFFFFF")
            resource(q+"/colors","<resources>\n"+
                "".join(f'    <color name="{k}">{v}</color>\n' for k,v in colors.items())+"</resources>")

    put("android/AndroidManifest.xml",xml(f'<manifest {NS}/>'))
    put("android/settings.gradle",'''pluginManagement { repositories { google(); mavenCentral(); gradlePluginPortal() } }
dependencyResolutionManagement { repositories { google(); mavenCentral() } }
rootProject.name = 'Delivery'
''')
    put("android/build.gradle",f'''plugins {{ id 'com.android.library' version '8.7.3' }}
android {{
    namespace '{pkg}'
    compileSdk 35
    defaultConfig {{ minSdk 28 }}
    compileOptions {{
        sourceCompatibility JavaVersion.VERSION_1_8
        targetCompatibility JavaVersion.VERSION_1_8
    }}
    sourceSets.main {{ manifest.srcFile 'AndroidManifest.xml'; java.srcDirs = ['java']; res.srcDirs = ['res'] }}
}}
''')

    template=(TEMPLATES/"demo.html").read_text()
    if not start:
        template=re.sub(r"(?ms)^\.scroll\{.*?(?=^\.more\{)", "",template)
        template=re.sub(r"(?ms)^function startup\(.*?(?=^function fixture\()", "",template)
        template=template.replace("else startup(board,i);","")
    if not notice:
        template=re.sub(r"(?ms)^\.more\{.*?(?=^</style>)","",template)
        template=re.sub(r"(?ms)^function fixture\(.*?(?=^function resize\()", "",template)
        template=template.replace("if(config.notice)fixture(board);else ","").replace("if(config.notice)align(board);","")
        template=template.replace("if(config.notice)setNotice(notice,false);","").replace("if(config.notice)setNotice(Boolean(i));else","")
        template=re.sub(r"(?m)^document.addEventListener\('keydown'.*\n","",template)
    if not live:
        template=template.replace("else if(config.live)liveLink(board);","").replace("if(config.live)liveLink(board);else ","")
        template=template.replace("if(config.live)syncLiveLink();","")
        template=template.replace("{if(config.notice)setNotice(Boolean(i));else{showLiveLink=Boolean(i);syncLiveLink();}}","()=>setNotice(Boolean(i))" if notice else "{}")
        template=template.replace("()=>()=>setNotice(Boolean(i))","()=>setNotice(Boolean(i))")
    if start:
        template=re.sub(r"(?ms)^const states=.*?(?=^document.querySelector\('#theme'\))","",template)
    if notice:
        # Remove startup and LiveLink only data from the reminder package.
        template=template.replace("let device=-1, notice=false, showLiveLink=false, detailTab=0;","let device=-1, notice=false;")
    fonts=[]
    for file, weight in (("HYQiHei-55S-7.woff2","400 500"),("HYQiHei-70S-10.woff2","600 800")):
        source=APP/"public/fonts"/file
        original_sources.append(source)
        url=data_url(source.read_bytes(),".woff2")
        fonts.append(f'@font-face{{font-family:Delivery;src:url("{url}") format("woff2");font-weight:{weight};font-display:swap}}')
    template=fill(template,LIVELINK=(TEMPLATES/"livelink.html").read_text() if live else "")
    keys=set(re.findall(r"var\((--[\w-]+)",template)) | set(native_tokens.values())
    keys={k for k in keys if k in DECLS[0]}
    tokens=[{k: d.get(k,DECLS[0][k]) for k in sorted(keys)} for d in DECLS]
    css="\n".join(f'{selector}{{\n'+ "".join(f"  {k}: {v};\n" for k,v in t.items())+"}"
        for selector,t in zip((":root",'[data-theme="dark"]'),tokens))
    html=fill(template,TITLE=name,TOKENS=css,FONTS="\n".join(fonts),DATA=json.dumps(config,ensure_ascii=False,separators=(",",":")))
    assert "@@" not in html
    put("demo/index.html",html)
    put("tokens/tokens.css",css+"\n")
    put("tokens/tokens.json",json.dumps({"source":"generated/tokens.css","light":tokens[0],"dark":tokens[1],
        "moduleOverride":{"banner":"#15205E / #FFFFFF / 白色 20%"} if live else
        {"scrim":"20% / 70%，深色与弹窗预览同源"} if notice else {}},ensure_ascii=False,indent=2)+"\n")

    docs_rule="无横向侧滑轨道，本模块不计算露边。横滑项目按全局规则取整到 1dp，数量不足不拉伸、不补内容，空数据不渲染；本模块使用独立网格或独立覆盖层。"
    md("README.md",name,f"版本 {VERSION}。解压后直接打开 [离线 Demo](demo/index.html)，可平铺、单画板预览和切换深浅色。\n\nAndroid 入口为 \`@layout/{docs_entry}\`，集成方式见 [实现说明](docs/IMPLEMENTATION.md)。")
    md("ADAPTATION_RULES.md","适配规则","Phone 360×800、Pad 竖 800×1280、Pad 横 1280×800；单位 dp。Demo 可等比缩放，Android 由窗口宽度、密度及资源限定符决定。\n\n"+rule+
        ("\n\n底栏不铺底色，使用 96dp 渐隐。业务区 72dp＋48dp 收尾，不包含宿主 16dp 手势条；宿主整机口径为 88dp＋48dp。" if start else ""))
    install_sig="Startup.bind(root, onHome, onInstallAll"+("" if returning else ", onAppInstall")+")"
    native=("先 inflate 入口，再调用 \`"+install_sig+"\`。底部动作与单应用安装由宿主接业务。"
            if start else "使用 \`DetailNotice.show(frame, moreButton, onClosed)\`；切回默认时调用 \`dismiss()\`。"
            "原生宿主以详情状态持有实例并冻结底层业务输入，离开详情清除。样例 XML 仅提供可测量的更多锚点。"
            if notice else "由详情滚动容器在 Tab 后、截图前 inflate 入口。按状态与当前 Tab 条件控制显示；隐藏时整段 GONE 或移除，无点击监听。")
    md("docs/IMPLEMENTATION.md","实现说明",native+
       "\n\nDemo 内嵌样式、脚本、字体与素材；Android 资源为本地矢量及 xxhdpi 位图。Java 使用系统中文字形回退；宿主可按已有字体规范替换。"+
       ("\n\n单项安装为离线示意，批量安装和进入首页只展示回调；本包不执行真实安装。" if start else
        "\n\n遮罩拦截触摸，保留外部状态及设备主题切换；Esc 和知道了关闭，无已读存储。" if notice else
        "\n\n活动配色为该 Banner 的独立视觉，深浅色一致；详情、评论、推荐控件仅演示显示条件。"))
    md("docs/XML_RESTORATION.md","XML 还原",f"入口：\`@layout/{docs_entry}\`；include："+
       ", ".join(f"\`@layout/{x}\`" for x in dependencies)+".\n\nPhone / Pad 竖横入口分别位于 \`layout\`、\`layout-sw600dp\`、\`layout-sw600dp-land\`；共享标题与内容槽，几何值在对应 values 中覆盖。"+
       ("\n\nJava 填充响应式宫格及业务底栏。" if start else
        "\n\n实际详情页由原生覆盖层动态测量锚点，宿主不需要采用样例锚点坐标。" if notice else
        "\n\n标题槽为零高度，避免重复生成宿主 Tab。"))
    refs="\n".join(f"- [Figma {n}]({FIGMA}?node-id={n.replace(':','-')})" for n in nodes)
    if live:
        refs += f"\n- [插画层]({FIGMA}?node-id=6682-248582) 为 Figma 3× 原生导出（270×210）。"
    md("docs/REFERENCES.md","设计与资源来源",refs+
       ("\n- 应用图标沿用当前预览；品牌图标仅用于示例识别。" if start else ""))
    md("docs/GLOBAL_CARD_RULE.md","全局侧滑卡片规则 · 本模块适用说明",docs_rule)
    md("docs/VISUAL_ACCEPTANCE.md","视觉验收",rule+
       "\n\n逐一检查三画板、深浅色和滚动。Android 真机视觉及实际业务回调由接入方验收，不能以资源、代码编译替代。")
    md("CHANGELOG.md","变更记录",f"- {VERSION}：根据当前真机预览，输出独立离线 Demo、Android 实现及规格。")

    source_fingerprints={}
    for p in original_sources:
        label=str(p.relative_to(APP)) if p.is_relative_to(APP) else "Figma:"+p.name
        source_fingerprints[label]=hashlib.sha256(p.read_bytes()).hexdigest()
    spec={"group_type_code":code,"group_type_name":group,"version":VERSION,"rule":rule,"figmaNodeIds":nodes,
          "androidLayout":docs_entry,"layoutDependencies":dependencies,"variants":layout_variants,
          "dependencies":{"androidCompileSdk":35,"androidMinSdk":28,"androidGradlePlugin":"8.7.3","demo":"无外部运行依赖"},
          "sourceCommit":run("git","rev-parse","HEAD",cwd=APP).strip(),
          "sourceMode":"workspace","sourceFingerprints":source_fingerprints}
    put("spec.json",json.dumps(spec,ensure_ascii=False,indent=2)+"\n")
    return code, group, pkg


def validate_and_zip(out, code, group, pkg, args, scratch, version=VERSION):
    native=out/"android"
    xml_files=list(native.rglob("*.xml"))
    run("xmllint","--noout",*xml_files)
    resources=scratch/"compiled.zip"
    run(args.aapt2,"compile","--dir",native/"res","-o",resources)
    manifest=scratch/"manifest.xml"
    manifest.write_text(xml(f'<manifest {NS} package="{pkg}"><uses-sdk android:minSdkVersion="28"/></manifest>'))
    java_dir=scratch/"java"
    run(args.aapt2,"link","-I",args.android_jar,"--manifest",manifest,"--java",java_dir,
        "-o",scratch/"resources.apk",resources)
    sources=[*java_dir.rglob("*.java"),*native.rglob("*.java")]
    run(args.javac,"--release","8","-encoding","UTF-8","-cp",args.android_jar,"-d",scratch/"classes",*sources)
    demo=(out/"demo/index.html").read_text()
    markup=re.sub(r"<script>.*?</script>", "",demo,flags=re.S)
    assert not re.search(r'\b(?:https?|file)://|<(?:script|link)\b[^>]+(?:src|href)=',markup)
    scripts=re.findall(r"<script>(.*?)</script>",demo,re.S)
    script=scratch/"demo.js"
    script.write_text("\n".join(scripts))
    run("node","--check",script)
    report=out/"docs/VISUAL_ACCEPTANCE.md"
    report.write_text(report.read_text()+
        f"\n已通过：{len(xml_files)} 个 Android XML 语法校验，AAPT2 资源编译与链接（含缺失引用检查），"
        +("实现代码及 R 类 javac 编译" if list(native.rglob("*.java")) else "纯 XML Banner，无业务 Java；生成的 R 类通过 javac 编译")
        +"，离线 Demo 静态依赖及脚本检查。\n")
    members={}
    for path in sorted(out.rglob("*")):
        if not path.is_file(): continue
        relative=path.relative_to(out).as_posix()
        if path.suffix in {".json",".md",".xml",".html",".java",".gradle",".css"}:
            ids=set(re.findall(r"\bv2_[a-z0-9_]+",path.read_text()))
            assert ids <= {code,code+"_content"}, (relative,ids)
        data=path.read_bytes()
        members[relative]={"bytes":len(data),"sha256":hashlib.sha256(data).hexdigest()}
    members["DELIVERY_MANIFEST.json"]={"self":True}
    (out/"DELIVERY_MANIFEST.json").write_text(json.dumps({"group_type_code":code,"group_type_name":group,
        "version":version,"files":members},ensure_ascii=False,indent=2)+"\n")
    archive=out.with_suffix(".zip")
    with zipfile.ZipFile(archive,"w",zipfile.ZIP_DEFLATED,compresslevel=8) as z:
        for relative in members:
            z.write(out/relative,relative)
    run("unzip","-t",archive)
    with zipfile.ZipFile(archive) as z:
        assert set(z.namelist())==set(members)
        for name, info in members.items():
            if "sha256" in info: assert hashlib.sha256(z.read(name)).hexdigest()==info["sha256"]
    print(f"{code}: {len(members)} files, {archive.stat().st_size:,} bytes",flush=True)
    return archive


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output",type=Path,default=APP/"generated/packages")
    parser.add_argument("--aapt2",default="aapt2")
    parser.add_argument("--android-jar",required=True,type=Path)
    parser.add_argument("--javac",default="javac")
    parser.add_argument("--livelink-art",type=Path,default=TEMPLATES/"livelink-art-3x.png",help="Original 270×210 Figma art")
    args=parser.parse_args()
    if args.livelink_art:
        with Image.open(args.livelink_art) as art:
            if art.size!=(270,210): parser.error("The Figma export must be exactly 270×210")
    output=args.output.resolve()
    output.mkdir(parents=True,exist_ok=True)
    with tempfile.TemporaryDirectory(prefix=".startup-delivery-",dir=output) as temp:
        stage=Path(temp)
        built=[]
        for slug in MODS:
            out=stage/("v2_"+slug)
            try:
                code,group,pkg=export_module(out,slug,args.livelink_art)
                scratch=stage/slug
                scratch.mkdir()
                archive=validate_and_zip(out,code,group,pkg,args,scratch)
                built.append((out,archive))
            except subprocess.CalledProcessError as e:
                raise SystemExit(e.output) from e
        for out,archive in built:
            dest=output/out.name
            if dest.exists(): shutil.rmtree(dest)
            out.replace(dest)
            archive.replace(output/archive.name)


if __name__=="__main__":
    main()
