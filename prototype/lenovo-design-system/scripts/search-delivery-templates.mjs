/* 搜索页交付包的 XML 模板。所有尺寸、颜色都引用既有 token，不在这里新造变量。 */

export const deliveryHeader = ({ slug, code, name, module }) => `<!--
  LENOVO V2 MODULE DELIVERY
  Keywords: 打包 下载 压缩包 交付包 ZIP DEMO 导出 交付 给研发 资源包 搜索页 搜索前 搜索中 搜索结果
  Package: ${slug}
  group_type_code: ${code}
  group_type_name: ${name}
  Module: ${module}
  Rule: 单模块一包；只包含本模块的规则、Demo、Android XML 与依赖资源。
  Structure: demo / android / tokens / docs / spec.json / DELIVERY_MANIFEST.json
  Restore: docs/XML_RESTORATION.md
-->
`;

export const pageXml = ({ headerInclude, floatHost = false, floatOnly = false }) => `<?xml version="1.0" encoding="utf-8"?>
${deliveryHeader({ slug: "search-page", code: "v2_search_page", name: "V2-搜索页", module: "搜索前 / 搜索中页面骨架" })}<FrameLayout xmlns:android="http://schemas.android.com/apk/res/android"
    android:layout_width="match_parent"
    android:layout_height="match_parent"
    android:background="${floatOnly ? "@android:color/transparent" : "@color/ui_basic_bg_base_1"}">

    <!-- 内容层：搜索前为热搜精选 + 榜单，搜索中为应用行 + 联想词。
         内容由代码按状态切换 content_search / content_suggest，二者都整屏滚动。 -->
    <FrameLayout
        android:id="@+id/searchContentHost"
        android:layout_width="match_parent"
        android:layout_height="match_parent"
        android:visibility="${floatOnly ? "gone" : "visible"}" />

    <!-- 顶部 144dp 渐隐：标题栏 86dp 之后仍留 58dp，不让首行被硬切。 -->
    <View
        android:id="@+id/searchTopOverlay"
        android:layout_width="match_parent"
        android:layout_height="@dimen/v2_search_top_overlay_height"
        android:layout_gravity="top"
        android:background="@drawable/lenovo_system_scroll_overlay_m"
        android:visibility="gone" />

    <!-- 底部渐隐：只在已滚动且未到底时显示。 -->
    <View
        android:id="@+id/searchBottomOverlay"
        android:layout_width="match_parent"
        android:layout_height="@dimen/v2_search_bottom_overlay_height"
        android:layout_gravity="bottom"
        android:background="@drawable/lenovo_system_scroll_overlay_bottom"
        android:visibility="gone" />

    <!-- 壳层：状态栏 30 + 搜索栏 56。容器透明，白底只留给搜索框本身。 -->
    <LinearLayout
        android:id="@+id/searchChrome"
        android:layout_width="match_parent"
        android:layout_height="wrap_content"
        android:layout_gravity="top"
        android:orientation="vertical">
        <include
            layout="@layout/lenovo_system_status_bar"
            android:layout_width="match_parent"
            android:layout_height="wrap_content" />
        <include
            layout="@layout/${headerInclude}"
            android:layout_width="match_parent"
            android:layout_height="wrap_content" />
    </LinearLayout>

${floatHost ? `    <!-- Pad 横屏浮窗：宽 400、距右 30、顶在壳层下 8、距屏幕底 30。
         高度不写死：上沿 marginTop、下沿 marginBottom 双向锚定，由屏幕可用高度推出。
         1280×800 画板上为 676dp；屏幕更矮时浮窗自动收矮，不会被裁到屏幕外。
         放在键盘之前，保证键盘能盖住浮窗下沿。 -->
    <FrameLayout
        android:id="@+id/searchFloatHost"
        android:layout_width="@dimen/v2_search_float_width"
        android:layout_height="match_parent"
        android:layout_gravity="top|end"
        android:layout_marginTop="@dimen/v2_search_float_top"
        android:layout_marginEnd="@dimen/v2_search_float_inset_end"
        android:layout_marginBottom="@dimen/v2_search_float_inset_end">
        <include
            layout="@layout/lenovo_v2_search_page_float"
            android:layout_width="match_parent"
            android:layout_height="match_parent" />
    </FrameLayout>
` : ""}    <!-- 键盘：设计交付用写评论键盘截图占位；真机接系统输入法，不加载这张图。 -->
    <ImageView
        android:id="@+id/searchKeyboard"
        android:layout_width="match_parent"
        android:layout_height="@dimen/v2_search_keyboard_height"
        android:layout_gravity="bottom"
        android:contentDescription="@null"
        android:scaleType="fitXY"
        android:visibility="gone" />

    <!-- HomeIndicator：搜索中用键盘图自带的那条，这个节点保持 gone。 -->
    <include
        android:id="@+id/searchHomeIndicator"
        layout="@layout/lenovo_system_home_indicator"
        android:layout_width="match_parent"
        android:layout_height="wrap_content"
        android:layout_gravity="bottom"
        android:visibility="gone" />

</FrameLayout>
`;

export const resultXml = ({ headerInclude }) => `<?xml version="1.0" encoding="utf-8"?>
${deliveryHeader({ slug: "search-page", code: "v2_search_page", name: "V2-搜索页", module: "搜索结果二级页骨架" })}<FrameLayout xmlns:android="http://schemas.android.com/apk/res/android"
    android:layout_width="match_parent"
    android:layout_height="match_parent"
    android:background="@color/ui_basic_bg_base_1">

    <FrameLayout
        android:id="@+id/searchResultContentHost"
        android:layout_width="match_parent"
        android:layout_height="match_parent" />

    <!-- 结果页固定 M 档 144dp；S 档 96 只剩 10dp 渐隐，会硬切。 -->
    <View
        android:id="@+id/searchResultTopOverlay"
        android:layout_width="match_parent"
        android:layout_height="@dimen/v2_search_top_overlay_height"
        android:layout_gravity="top"
        android:background="@drawable/lenovo_system_scroll_overlay_m"
        android:visibility="gone" />

    <View
        android:id="@+id/searchResultBottomOverlay"
        android:layout_width="match_parent"
        android:layout_height="@dimen/v2_search_bottom_overlay_height"
        android:layout_gravity="bottom"
        android:background="@drawable/lenovo_system_scroll_overlay_bottom"
        android:visibility="gone" />

    <LinearLayout
        android:id="@+id/searchResultChrome"
        android:layout_width="match_parent"
        android:layout_height="wrap_content"
        android:layout_gravity="top"
        android:orientation="vertical">
        <include
            layout="@layout/lenovo_system_status_bar"
            android:layout_width="match_parent"
            android:layout_height="wrap_content" />
        <include
            layout="@layout/${headerInclude}"
            android:layout_width="match_parent"
            android:layout_height="wrap_content" />
    </LinearLayout>

    <include
        android:id="@+id/searchResultHomeIndicator"
        layout="@layout/lenovo_system_home_indicator"
        android:layout_width="match_parent"
        android:layout_height="wrap_content"
        android:layout_gravity="bottom" />
</FrameLayout>
`;

export const contentSearchXml = ({
  suggestOnly = false,
  inlinePadding = "v2_search_padding_inline",
  topPadding = "v2_search_padding_top",
  bottomPadding = "v2_search_padding_bottom",
  suggestVisible = false,
} = {}) => `<?xml version="1.0" encoding="utf-8"?>
<!-- 搜索前 / 搜索中内容。热搜段与联想段按状态切换 visibility，不重建页面。 -->
<androidx.core.widget.NestedScrollView xmlns:android="http://schemas.android.com/apk/res/android"
    android:id="@+id/searchContentScroll"
    android:layout_width="match_parent"
    android:layout_height="match_parent"
    android:clipToPadding="false"
    android:fillViewport="true"
    android:scrollbars="none">

    <LinearLayout
        android:layout_width="match_parent"
        android:layout_height="wrap_content"
        android:orientation="vertical"
        android:paddingTop="@dimen/${topPadding}"
        android:paddingBottom="@dimen/${bottomPadding}">

${suggestOnly ? "" : `        <!-- 搜索前：热搜精选标题 + 2 行横滑应用卡 + 应用榜 / 游戏榜。 -->
        <include
            layout="@layout/lenovo_list_section_title_bar"
            android:layout_width="match_parent"
            android:layout_height="@dimen/h_m3" />
        <androidx.recyclerview.widget.RecyclerView
            android:id="@+id/hotSearchGrid"
            android:layout_width="match_parent"
            android:layout_height="wrap_content"
            android:clipToPadding="false"
            android:overScrollMode="never"
            android:scrollbars="none" />
        <Space
            android:layout_width="match_parent"
            android:layout_height="@dimen/v2_search_section_gap" />
        <LinearLayout
            android:id="@+id/hotSearchRankRow"
            android:layout_width="match_parent"
            android:layout_height="wrap_content"
            android:baselineAligned="false"
            android:orientation="horizontal" />
`}
        <!-- 搜索中：应用行 V05 + 联想词 icon 变体。两块之间间距 0。 -->
        <LinearLayout
            android:id="@+id/searchSuggestGroup"
            android:layout_width="match_parent"
            android:layout_height="wrap_content"
            android:orientation="vertical"
            android:visibility="${suggestVisible ? "visible" : "gone"}">
            <androidx.recyclerview.widget.RecyclerView
                android:id="@+id/searchSuggestApps"
                android:layout_width="match_parent"
                android:layout_height="wrap_content"
                android:clipToPadding="false"
                android:overScrollMode="never"
                android:paddingStart="@dimen/${inlinePadding}"
                android:paddingEnd="@dimen/${inlinePadding}"
                android:scrollbars="none" />
            <androidx.recyclerview.widget.RecyclerView
                android:id="@+id/searchSuggestTerms"
                android:layout_width="match_parent"
                android:layout_height="wrap_content"
                android:clipToPadding="false"
                android:overScrollMode="never"
                android:paddingStart="@dimen/${inlinePadding}"
                android:paddingEnd="@dimen/${inlinePadding}"
                android:scrollbars="none" />
        </LinearLayout>
    </LinearLayout>
</androidx.core.widget.NestedScrollView>
`;

export const contentResultXml = `<?xml version="1.0" encoding="utf-8"?>
<!-- 搜索结果列表。GridLayoutManager spanCount 取 @integer/v2_search_result_columns；
     推广行、普通行、素材行、更多人喜欢组通过 item viewType 区分；
     更多人喜欢组用 SpanSizeLookup 占满整排。 -->
<androidx.recyclerview.widget.RecyclerView xmlns:android="http://schemas.android.com/apk/res/android"
    android:id="@+id/searchResultList"
    android:layout_width="match_parent"
    android:layout_height="match_parent"
    android:clipToPadding="false"
    android:overScrollMode="never"
    android:paddingStart="@dimen/v2_search_padding_inline"
    android:paddingTop="@dimen/v2_search_padding_top"
    android:paddingEnd="@dimen/v2_search_padding_inline"
    android:paddingBottom="@dimen/v2_search_result_padding_bottom"
    android:scrollbars="none" />
`;

export const resultRowXml = `<?xml version="1.0" encoding="utf-8"?>
<!-- 搜索结果普通行：V03，50 图标 + 名称 + 安装信息 + 一句话描述，有分割线。 -->
<FrameLayout xmlns:android="http://schemas.android.com/apk/res/android"
    android:layout_width="match_parent"
    android:layout_height="@dimen/h_xl">
    <include
        layout="@layout/lenovo_list_app_item_v03"
        android:layout_width="match_parent"
        android:layout_height="@dimen/h_xl" />
</FrameLayout>
`;

export const promoRowXml = `<?xml version="1.0" encoding="utf-8"?>
<!-- 搜索结果第一条推广卡：80dp、r/m3、左 functional-2 白名单色到右 graphite-1。
     左侧颜色由代码从 5 个 functional-2 白名单（orange/green/blue/teal/purple）中按 app id 散列选，
     red、yellow、vividred 禁用；XML 用 blue-2 作默认占位。
     按钮固定 Button V03 绿色底；本行不画 DividerInRow。 -->
<FrameLayout xmlns:android="http://schemas.android.com/apk/res/android"
    android:layout_width="match_parent"
    android:layout_height="@dimen/h_xl"
    android:background="@drawable/lenovo_v2_search_promo_bg"
    android:clipToOutline="true"
    android:outlineProvider="background">
    <LinearLayout
        android:layout_width="match_parent"
        android:layout_height="@dimen/h_xl"
        android:foreground="@drawable/lenovo_list_app_item_pressed_overlay"
        android:gravity="center_vertical"
        android:orientation="horizontal"
        android:paddingEnd="@dimen/size_12">
        <FrameLayout
            android:layout_width="@dimen/h_xl"
            android:layout_height="match_parent">
            <ImageView
                android:id="@+id/searchPromoIcon"
                android:layout_width="@dimen/size_50"
                android:layout_height="@dimen/size_50"
                android:layout_gravity="center"
                android:background="@drawable/lenovo_accessory_image_appicon_bg"
                android:clipToOutline="true"
                android:contentDescription="@null"
                android:scaleType="centerCrop" />
        </FrameLayout>
        <LinearLayout
            android:layout_width="0dp"
            android:layout_height="wrap_content"
            android:layout_weight="1"
            android:orientation="vertical">
            <TextView
                android:id="@+id/searchPromoName"
                style="@style/Type.Title1.Bold"
                android:layout_width="match_parent"
                android:layout_height="wrap_content"
                android:ellipsize="end"
                android:maxLines="1"
                android:textColor="@color/ui_basic_text_1" />
            <TextView
                android:id="@+id/searchPromoSecondary"
                style="@style/Type.Subtitle2.Regular"
                android:layout_width="match_parent"
                android:layout_height="wrap_content"
                android:ellipsize="end"
                android:maxLines="1"
                android:textColor="@color/ui_basic_text_2" />
            <TextView
                android:id="@+id/searchPromoDescription"
                style="@style/Type.Subtitle2.Regular"
                android:layout_width="match_parent"
                android:layout_height="wrap_content"
                android:ellipsize="end"
                android:maxLines="1"
                android:textColor="@color/ui_basic_text_2" />
        </LinearLayout>
        <Button
            android:id="@+id/searchPromoAction"
            style="@style/Type.Button2.Regular"
            android:layout_width="wrap_content"
            android:layout_height="@dimen/h_m2"
            android:background="@drawable/lenovo_button_green_selector"
            android:minWidth="@dimen/mw_button_m3"
            android:minHeight="@dimen/h_m2"
            android:paddingStart="@dimen/p_button_m2"
            android:paddingEnd="@dimen/p_button_m2"
            android:text="安装"
            android:textColor="@color/lenovo_button_green_text"
            android:textSize="@dimen/size_button_14" />
    </LinearLayout>
</FrameLayout>
`;

export const mediaListXml = `<?xml version="1.0" encoding="utf-8"?>
<!-- Phone 搜索结果第二条下方的素材轨道。四种组合共用这个容器：
     纯 9:16 用 3.1（3 整卡 + 露 8）；纯 16:9、视频 + 9:16、视频 + 16:9 用 1.1。
     卡片宽高由 item 布局和列数参数决定，不在这里写死。 -->
<androidx.recyclerview.widget.RecyclerView xmlns:android="http://schemas.android.com/apk/res/android"
    android:id="@+id/searchResultMediaList"
    android:layout_width="match_parent"
    android:layout_height="wrap_content"
    android:clipToPadding="false"
    android:orientation="horizontal"
    android:overScrollMode="never"
    android:paddingStart="@dimen/spacing_screen_margin_phone"
    android:paddingEnd="@dimen/spacing_list_item_padding_phone"
    android:scrollbars="none" />
`;

export const mediaItemXml = `<?xml version="1.0" encoding="utf-8"?>
<!-- 素材卡：9:16 竖图 104 x 185（Phone 3.1）；16:9 横图 328 x 185（1.1）。
     视频卡叠 Player 按钮；图片卡只放 ImageView。 -->
<FrameLayout xmlns:android="http://schemas.android.com/apk/res/android"
    android:layout_width="wrap_content"
    android:layout_height="wrap_content"
    android:background="@drawable/lenovo_v2_search_media_item_bg"
    android:clipToOutline="true"
    android:outlineProvider="background">
    <ImageView
        android:id="@+id/searchMediaImage"
        android:layout_width="match_parent"
        android:layout_height="match_parent"
        android:contentDescription="@null"
        android:scaleType="centerCrop" />
    <include
        android:id="@+id/searchMediaPlayer"
        layout="@layout/lenovo_player_button_off_m"
        android:layout_width="wrap_content"
        android:layout_height="wrap_content"
        android:layout_gravity="center" />
</FrameLayout>
`;

export const moreLikeXml = `<?xml version="1.0" encoding="utf-8"?>
<!-- 下载这个应用的人还喜欢：白卡 r/l1，40dp 小标题 + 单行 AppCollection S。
     外层左右 14 / 30，白卡上下各 8；内容列表左右和底部 8；末卡 icon 露 screen_margin / 2。
     推荐卡全局只保留一张，永远跟随最后一次点安装的应用；旧位置的卡片先移除。
     三角锚点 12 x 8dp，底边贴白卡上沿、尖端朝上，水平中心对齐该应用 50dp 图标的中心。
     三角位置由 adapter 按「列序号 × 列宽 + 行内 12dp + 25dp - 6dp」写入 translationX。 -->
<FrameLayout xmlns:android="http://schemas.android.com/apk/res/android"
    android:layout_width="match_parent"
    android:layout_height="wrap_content"
    android:clipChildren="false"
    android:paddingBottom="@dimen/p_list_item_2">
    <!-- 三角尖角：底边贴白卡上沿、尖端朝上；translationX 由 adapter 按点击应用的列位置写入。 -->
    <View
        android:id="@+id/searchMoreLikeAnchor"
        android:layout_width="@dimen/size_12"
        android:layout_height="@dimen/p_list_item_2"
        android:layout_gravity="top|start"
        android:background="@drawable/lenovo_v2_search_more_like_anchor_bg" />
    <LinearLayout
        android:layout_width="match_parent"
        android:layout_height="wrap_content"
        android:layout_marginTop="@dimen/p_list_item_2"
        android:background="@drawable/lenovo_v2_search_more_like_bg"
        android:orientation="vertical">
        <TextView
            android:id="@+id/searchMoreLikeTitle"
            android:layout_width="match_parent"
            android:layout_height="@dimen/h_m3"
            android:fontFamily="@string/font_hyqihei"
            android:gravity="center_vertical"
            android:paddingStart="@dimen/p_list_item_4"
            android:paddingEnd="@dimen/p_list_item_4"
            android:text="下载这个应用的人还喜欢"
            android:textColor="@color/ui_basic_text_2"
            android:textSize="@dimen/size_button_14" />
        <androidx.recyclerview.widget.RecyclerView
            android:id="@+id/searchMoreLikeList"
            android:layout_width="match_parent"
            android:layout_height="wrap_content"
            android:clipToPadding="false"
            android:orientation="horizontal"
            android:overScrollMode="never"
            android:paddingStart="@dimen/p_list_item_2"
            android:paddingEnd="@dimen/p_list_item_2"
            android:paddingBottom="@dimen/p_list_item_2"
            android:scrollbars="none" />
    </LinearLayout>
</FrameLayout>
`;

export const moreLikeAnchorXml = `<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="12dp"
    android:height="8dp"
    android:viewportWidth="12"
    android:viewportHeight="8">
    <path
        android:fillColor="@color/ui_basic_bg_base_3"
        android:pathData="M6,0 L12,8 L0,8 Z" />
</vector>
`;

export const floatShellXml = `<?xml version="1.0" encoding="utf-8"?>
<!-- Pad 横屏搜索前 / 搜索中浮窗：宽 400、r/l1、bg/base/3。
     高度由宿主两端锚定（顶 = 壳层 + 8，底 = 屏幕边距 30），本层铺满宿主即为最终高度。
     投影用宿主 effect/shadow_card，不在布局里写死 elevation。 -->
<FrameLayout xmlns:android="http://schemas.android.com/apk/res/android"
    android:layout_width="match_parent"
    android:layout_height="match_parent"
    android:background="@drawable/lenovo_v2_search_float_bg"
    android:clipToOutline="true"
    android:outlineProvider="background">
    <FrameLayout
        android:id="@+id/searchFloatContentHost"
        android:layout_width="match_parent"
        android:layout_height="match_parent" />
</FrameLayout>
`;

export const padHeaderXml = `<?xml version="1.0" encoding="utf-8"?>
<!-- Pad 横屏来源频道顶栏：Tab + 展开中的搜索框 344 + 下载 40，右侧 30。
     没有关闭圆钮；点浮窗外或按返回收起。 -->
<LinearLayout xmlns:android="http://schemas.android.com/apk/res/android"
    android:layout_width="match_parent"
    android:layout_height="@dimen/h_l3"
    android:gravity="center_vertical"
    android:orientation="horizontal"
    android:paddingStart="@dimen/spacing_app_group_padding_pad"
    android:paddingEnd="@dimen/spacing_app_group_padding_pad">
    <TextView
        android:layout_width="wrap_content"
        android:layout_height="wrap_content"
        android:fontFamily="@string/font_hyqihei"
        android:text="探索"
        android:textColor="@color/ui_basic_text_1"
        android:textSize="@dimen/size_title_16"
        android:textFontWeight="600" />
    <TextView
        android:layout_width="wrap_content"
        android:layout_height="wrap_content"
        android:layout_marginStart="@dimen/size_20"
        android:fontFamily="@string/font_hyqihei"
        android:text="精选"
        android:textColor="@color/ui_basic_text_2"
        android:textSize="@dimen/size_title_16" />
    <TextView
        android:layout_width="wrap_content"
        android:layout_height="wrap_content"
        android:layout_marginStart="@dimen/size_20"
        android:fontFamily="@string/font_hyqihei"
        android:text="排行"
        android:textColor="@color/ui_basic_text_2"
        android:textSize="@dimen/size_title_16" />
    <TextView
        android:layout_width="wrap_content"
        android:layout_height="wrap_content"
        android:layout_marginStart="@dimen/size_20"
        android:fontFamily="@string/font_hyqihei"
        android:text="分类"
        android:textColor="@color/ui_basic_text_2"
        android:textSize="@dimen/size_title_16" />
    <Space
        android:layout_width="0dp"
        android:layout_height="1dp"
        android:layout_weight="1" />
    <LinearLayout
        android:layout_width="@dimen/v2_search_pad_search_width"
        android:layout_height="@dimen/h_m3"
        android:background="@drawable/lenovo_search_field_active_bg"
        android:gravity="center_vertical"
        android:orientation="horizontal">
        <ImageView
            android:layout_width="@dimen/size_40"
            android:layout_height="@dimen/size_40"
            android:contentDescription="@null"
            android:padding="9dp"
            android:src="@drawable/ic_search_outline" />
        <TextView
            android:id="@+id/searchPadQuery"
            android:layout_width="0dp"
            android:layout_height="wrap_content"
            android:layout_weight="1"
            android:ellipsize="end"
            android:fontFamily="@string/font_hyqihei"
            android:maxLines="1"
            android:textColor="@color/ui_basic_text_1"
            android:textSize="@dimen/size_title_16" />
        <ImageView
            android:id="@+id/searchPadClear"
            android:layout_width="@dimen/size_40"
            android:layout_height="@dimen/size_40"
            android:contentDescription="@null"
            android:padding="11dp"
            android:src="@drawable/ic_close_circle_filled"
            android:tint="@color/ui_basic_text_4" />
    </LinearLayout>
    <FrameLayout
        android:layout_width="@dimen/size_40"
        android:layout_height="@dimen/size_40"
        android:layout_marginStart="@dimen/spacing_list_item_gap_pad"
        android:background="@drawable/lenovo_titlebar_floating_bg">
        <ImageView
            android:layout_width="@dimen/size_26"
            android:layout_height="@dimen/size_26"
            android:layout_gravity="center"
            android:contentDescription="@null"
            android:src="@drawable/lenovo_titlebar_ic_download" />
    </FrameLayout>
</LinearLayout>
`;

export const padPortraitHeaderXml = ({ showClear = true } = {}) => `<?xml version="1.0" encoding="utf-8"?>
<!-- Pad 竖屏顶栏：56 高，左右 30；搜索框自适应，关闭圆钮 40。
     结果页把 clear 设为 gone，搜索框文字仍用 text/1。 -->
<LinearLayout xmlns:android="http://schemas.android.com/apk/res/android"
    android:layout_width="match_parent"
    android:layout_height="@dimen/h_l3"
    android:gravity="center_vertical"
    android:orientation="horizontal"
    android:paddingStart="@dimen/spacing_app_group_padding_pad"
    android:paddingEnd="@dimen/spacing_app_group_padding_pad">
    <LinearLayout
        android:layout_width="0dp"
        android:layout_height="@dimen/h_m3"
        android:layout_weight="1"
        android:background="@drawable/lenovo_search_field_active_bg"
        android:gravity="center_vertical"
        android:orientation="horizontal">
        <ImageView
            android:layout_width="@dimen/size_40"
            android:layout_height="@dimen/size_40"
            android:contentDescription="@null"
            android:padding="9dp"
            android:src="@drawable/ic_search_outline" />
        <TextView
            android:id="@+id/searchPadPortraitQuery"
            android:layout_width="0dp"
            android:layout_height="wrap_content"
            android:layout_weight="1"
            android:ellipsize="end"
            android:fontFamily="@string/font_hyqihei"
            android:maxLines="1"
            android:textColor="@color/ui_basic_text_1"
            android:textSize="@dimen/size_title_16" />
${showClear ? `        <ImageView
            android:id="@+id/searchPadPortraitClear"
            android:layout_width="@dimen/size_40"
            android:layout_height="@dimen/size_40"
            android:contentDescription="@null"
            android:padding="11dp"
            android:src="@drawable/ic_close_circle_filled"
            android:tint="@color/ui_basic_text_4" />
` : ""}
    </LinearLayout>
    <FrameLayout
        android:id="@+id/searchPadPortraitClose"
        android:layout_width="@dimen/size_40"
        android:layout_height="@dimen/size_40"
        android:layout_marginStart="@dimen/spacing_list_item_gap_pad"
        android:background="@drawable/lenovo_titlebar_floating_bg">
        <ImageView
            android:layout_width="@dimen/size_26"
            android:layout_height="@dimen/size_26"
            android:layout_gravity="center"
            android:contentDescription="@null"
            android:src="@drawable/lenovo_titlebar_ic_close" />
    </FrameLayout>
</LinearLayout>
`;

export const phoneHeaderXml = ({ showClear = true } = {}) => `<?xml version="1.0" encoding="utf-8"?>
<!-- Phone 顶栏：56 高，左右 14；搜索框自适应，框内清除 40，右侧关闭圆钮 40。 -->
<LinearLayout xmlns:android="http://schemas.android.com/apk/res/android"
    android:layout_width="match_parent"
    android:layout_height="@dimen/h_l3"
    android:gravity="center_vertical"
    android:orientation="horizontal"
    android:paddingStart="@dimen/spacing_app_group_padding_phone"
    android:paddingEnd="@dimen/spacing_app_group_padding_phone">
    <LinearLayout
        android:layout_width="0dp"
        android:layout_height="@dimen/h_m3"
        android:layout_weight="1"
        android:background="@drawable/lenovo_search_field_active_bg"
        android:gravity="center_vertical"
        android:orientation="horizontal">
        <ImageView
            android:layout_width="@dimen/size_40"
            android:layout_height="@dimen/size_40"
            android:contentDescription="@null"
            android:padding="9dp"
            android:src="@drawable/ic_search_outline" />
        <TextView
            android:id="@+id/searchPhoneQuery"
            android:layout_width="0dp"
            android:layout_height="wrap_content"
            android:layout_weight="1"
            android:ellipsize="end"
            android:fontFamily="@string/font_hyqihei"
            android:maxLines="1"
            android:textColor="@color/ui_basic_text_1"
            android:textSize="@dimen/size_title_16" />
${showClear ? `        <ImageView
            android:id="@+id/searchPhoneClear"
            android:layout_width="@dimen/size_40"
            android:layout_height="@dimen/size_40"
            android:contentDescription="@null"
            android:padding="11dp"
            android:src="@drawable/ic_close_circle_filled"
            android:tint="@color/ui_basic_text_4" />
` : ""}
    </LinearLayout>
    <FrameLayout
        android:id="@+id/searchPhoneClose"
        android:layout_width="@dimen/size_40"
        android:layout_height="@dimen/size_40"
        android:layout_marginStart="@dimen/spacing_list_item_gap_phone"
        android:background="@drawable/lenovo_titlebar_floating_bg">
        <ImageView
            android:layout_width="@dimen/size_26"
            android:layout_height="@dimen/size_26"
            android:layout_gravity="center"
            android:contentDescription="@null"
            android:src="@drawable/lenovo_titlebar_ic_close" />
    </FrameLayout>
</LinearLayout>
`;

export const padResultHeaderXml = `<?xml version="1.0" encoding="utf-8"?>
<!-- Pad 横屏结果页顶栏：左侧「搜索结果」大标题（Type.Title4.Bold 24 / text-1），
     右侧搜索框（默认 288，点开后就地展开到 344）+ 16 + 关闭 40，组右贴 30。 -->
<LinearLayout xmlns:android="http://schemas.android.com/apk/res/android"
    android:layout_width="match_parent"
    android:layout_height="@dimen/h_l3"
    android:gravity="center_vertical"
    android:orientation="horizontal"
    android:paddingStart="@dimen/spacing_app_group_padding_pad"
    android:paddingEnd="@dimen/spacing_app_group_padding_pad">
    <TextView
        android:id="@+id/searchResultPadTitle"
        style="@style/Type.Title4.Bold"
        android:layout_width="0dp"
        android:layout_height="wrap_content"
        android:layout_weight="1"
        android:ellipsize="end"
        android:maxLines="1"
        android:text="搜索结果"
        android:textColor="@color/ui_basic_text_1" />
    <LinearLayout
        android:id="@+id/searchResultPadField"
        android:layout_width="@dimen/v2_search_result_pad_search_width"
        android:layout_height="@dimen/h_m3"
        android:background="@drawable/lenovo_search_field_active_bg"
        android:gravity="center_vertical"
        android:orientation="horizontal">
        <ImageView
            android:layout_width="@dimen/size_40"
            android:layout_height="@dimen/size_40"
            android:contentDescription="@null"
            android:padding="9dp"
            android:src="@drawable/ic_search_outline" />
        <TextView
            android:id="@+id/searchResultPadQuery"
            android:layout_width="0dp"
            android:layout_height="wrap_content"
            android:layout_weight="1"
            android:ellipsize="end"
            android:fontFamily="@string/font_hyqihei"
            android:maxLines="1"
            android:textColor="@color/ui_basic_text_1"
            android:textSize="@dimen/size_title_16" />
    </LinearLayout>
    <FrameLayout
        android:id="@+id/searchResultPadClose"
        android:layout_width="@dimen/size_40"
        android:layout_height="@dimen/size_40"
        android:layout_marginStart="@dimen/spacing_list_item_gap_pad"
        android:background="@drawable/lenovo_titlebar_floating_bg">
        <ImageView
            android:layout_width="@dimen/size_26"
            android:layout_height="@dimen/size_26"
            android:layout_gravity="center"
            android:contentDescription="@null"
            android:src="@drawable/lenovo_titlebar_ic_close" />
    </FrameLayout>
</LinearLayout>
`;

export const v05RowXml = `<?xml version="1.0" encoding="utf-8"?>
<!-- ListItemApp Page V05：50 图标（80 Icon 区内居中）+ 名称 + 安装信息两个字段，无分割线。 -->
<LinearLayout xmlns:android="http://schemas.android.com/apk/res/android"
    android:layout_width="match_parent"
    android:layout_height="@dimen/h_xl"
    android:background="@android:color/transparent"
    android:foreground="@drawable/lenovo_list_app_item_pressed_overlay"
    android:gravity="center_vertical"
    android:orientation="horizontal"
    android:paddingEnd="@dimen/size_12">
    <FrameLayout
        android:layout_width="@dimen/h_xl"
        android:layout_height="match_parent">
        <ImageView
            android:id="@+id/listAppIconV05"
            android:layout_width="@dimen/size_50"
            android:layout_height="@dimen/size_50"
            android:layout_gravity="center"
            android:background="@drawable/lenovo_accessory_image_appicon_bg"
            android:clipToOutline="true"
            android:contentDescription="@null"
            android:scaleType="centerCrop" />
    </FrameLayout>
    <LinearLayout
        android:layout_width="0dp"
        android:layout_height="match_parent"
        android:layout_weight="1"
        android:gravity="center_vertical"
        android:orientation="horizontal">
        <LinearLayout
            android:layout_width="0dp"
            android:layout_height="wrap_content"
            android:layout_weight="1"
            android:orientation="vertical">
            <TextView
                android:id="@+id/listAppNameV05"
                style="@style/Type.Title1.Bold"
                android:layout_width="match_parent"
                android:layout_height="wrap_content"
                android:ellipsize="end"
                android:maxLines="1"
                android:textColor="@color/ui_basic_text_1" />
            <TextView
                android:id="@+id/listAppSecondaryV05"
                style="@style/Type.Subtitle2.Regular"
                android:layout_width="match_parent"
                android:layout_height="wrap_content"
                android:ellipsize="end"
                android:maxLines="1"
                android:textColor="@color/ui_basic_text_2" />
        </LinearLayout>
        <Button
            android:id="@+id/listAppActionV05"
            style="@style/Type.Button2.Regular"
            android:layout_width="wrap_content"
            android:layout_height="@dimen/h_m2"
            android:background="@drawable/lenovo_button_default_selector"
            android:minWidth="@dimen/mw_button_m3"
            android:minHeight="@dimen/h_m2"
            android:paddingStart="@dimen/p_button_m2"
            android:paddingEnd="@dimen/p_button_m2"
            android:text="安装"
            android:textColor="@color/lenovo_button_default_text"
            android:textSize="@dimen/size_button_14" />
    </LinearLayout>
</LinearLayout>
`;

export const v03RowXml = `<?xml version="1.0" encoding="utf-8"?>
<!-- ListItemApp Page V03：50 图标 + 名称 + 安装信息 + 一句话描述，底部 DividerInRow。 -->
<FrameLayout xmlns:android="http://schemas.android.com/apk/res/android"
    android:layout_width="match_parent"
    android:layout_height="@dimen/h_xl">
    <LinearLayout
        android:layout_width="match_parent"
        android:layout_height="@dimen/h_xl"
        android:background="@android:color/transparent"
        android:foreground="@drawable/lenovo_list_app_item_pressed_overlay"
        android:gravity="center_vertical"
        android:orientation="horizontal"
        android:paddingEnd="@dimen/size_12">
        <FrameLayout
            android:layout_width="@dimen/h_xl"
            android:layout_height="match_parent">
            <ImageView
                android:id="@+id/listAppIconV03"
                android:layout_width="@dimen/size_50"
                android:layout_height="@dimen/size_50"
                android:layout_gravity="center"
                android:background="@drawable/lenovo_accessory_image_appicon_bg"
                android:clipToOutline="true"
                android:contentDescription="@null"
                android:scaleType="centerCrop" />
        </FrameLayout>
        <LinearLayout
            android:layout_width="0dp"
            android:layout_height="match_parent"
            android:layout_weight="1"
            android:gravity="center_vertical"
            android:orientation="horizontal">
            <LinearLayout
                android:layout_width="0dp"
                android:layout_height="wrap_content"
                android:layout_weight="1"
                android:orientation="vertical">
                <TextView
                    android:id="@+id/listAppNameV03"
                    style="@style/Type.Title1.Bold"
                    android:layout_width="match_parent"
                    android:layout_height="wrap_content"
                    android:ellipsize="end"
                    android:maxLines="1"
                    android:textColor="@color/ui_basic_text_1" />
                <TextView
                    android:id="@+id/listAppSecondaryV03"
                    style="@style/Type.Subtitle2.Regular"
                    android:layout_width="match_parent"
                    android:layout_height="wrap_content"
                    android:ellipsize="end"
                    android:maxLines="1"
                    android:textColor="@color/ui_basic_text_2" />
                <TextView
                    android:id="@+id/listAppDescriptionV03"
                    style="@style/Type.Subtitle2.Regular"
                    android:layout_width="match_parent"
                    android:layout_height="wrap_content"
                    android:ellipsize="end"
                    android:maxLines="1"
                    android:textColor="@color/ui_basic_text_2" />
            </LinearLayout>
            <Button
                android:id="@+id/listAppActionV03"
                style="@style/Type.Button2.Regular"
                android:layout_width="wrap_content"
                android:layout_height="@dimen/h_m2"
                android:background="@drawable/lenovo_button_default_selector"
                android:minWidth="@dimen/mw_button_m3"
                android:minHeight="@dimen/h_m2"
                android:paddingStart="@dimen/p_button_m2"
                android:paddingEnd="@dimen/p_button_m2"
                android:text="安装"
                android:textColor="@color/lenovo_button_default_text"
                android:textSize="@dimen/size_button_14" />
        </LinearLayout>
    </LinearLayout>
    <View
        android:id="@+id/listAppDividerV03"
        android:layout_width="match_parent"
        android:layout_height="@dimen/stroke_width"
        android:layout_gravity="bottom"
        android:layout_marginStart="@dimen/h_xl"
        android:layout_marginEnd="@dimen/v2_list_divider_inset_end"
        android:background="@color/ui_basic_line_1" />
</FrameLayout>
`;

export const iconTextRowXml = `<?xml version="1.0" encoding="utf-8"?>
<!-- ListIteText S 的 icon 变体：40 高，16dp 图标 + 四周 12dp 形成 40 x 40 行首，
     图标与文本区间距 0，图标 text/1，分割线紧贴 40 容器底部。 -->
<LinearLayout xmlns:android="http://schemas.android.com/apk/res/android"
    android:layout_width="match_parent"
    android:layout_height="@dimen/h_m3"
    android:gravity="center_vertical"
    android:orientation="horizontal">
    <FrameLayout
        android:layout_width="@dimen/h_m3"
        android:layout_height="@dimen/h_m3"
        android:padding="@dimen/size_12">
        <ImageView
            android:layout_width="@dimen/size_16"
            android:layout_height="@dimen/size_16"
            android:layout_gravity="center"
            android:contentDescription="@null"
            android:src="@drawable/ic_search_outline"
            android:tint="@color/ui_basic_text_1" />
    </FrameLayout>
    <FrameLayout
        android:layout_width="0dp"
        android:layout_height="match_parent"
        android:layout_weight="1">
        <TextView
            android:id="@+id/listSuggestionText"
            android:layout_width="match_parent"
            android:layout_height="match_parent"
            android:ellipsize="end"
            android:fontFamily="@string/font_hyqihei"
            android:gravity="center_vertical"
            android:maxLines="1"
            android:textColor="@color/ui_basic_text_1"
            android:textSize="@dimen/size_button_14" />
        <View
            android:id="@+id/listSuggestionDivider"
            android:layout_width="match_parent"
            android:layout_height="@dimen/stroke_width"
            android:layout_gravity="bottom"
            android:background="@color/ui_basic_line_1" />
    </FrameLayout>
</LinearLayout>
`;

export const promoBgXml = `<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle">
    <corners android:radius="@dimen/r_m3" />
    <gradient
        android:angle="0"
        android:endColor="@color/functional_graphite_1"
        android:startColor="@color/functional_blue_2"
        android:type="linear" />
</shape>
`;

export const moreLikeBgXml = `<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle">
    <corners android:radius="@dimen/r_l1" />
    <solid android:color="@color/ui_basic_bg_base_3" />
</shape>
`;

export const floatBgXml = `<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle">
    <corners android:radius="@dimen/r_l1" />
    <solid android:color="@color/ui_basic_bg_base_3" />
</shape>
`;

export const mediaItemBgXml = `<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle">
    <corners android:radius="@dimen/r_l1" />
    <solid android:color="@color/ui_basic_fill_element_1" />
</shape>
`;
