class AppUpdatesBinder(private val root: View, private val onUpdate: (App) -> Unit,
    private val onNavigate: (String) -> Unit, private val onPause: (App) -> Unit = {}) {
    data class App(val id: String, val name: String, val icon: Int, val notes: String,
        val group: String = "recommended", val version: String = "7.8.47", val downloadMb: Int = 0)
    private val prefs = root.context.getSharedPreferences("lenovo_updates", Context.MODE_PRIVATE)
    private val ignored = prefs.getStringSet("ignoredVersions", emptySet())!!.toMutableSet()
    private val taskStates = mutableMapOf<String, String>()
    private val taskProgress = mutableMapOf<String, Int>()
    private val expanded = mutableSetOf<String>()
    private val descriptions = mutableSetOf<String>()
    private var apps = sampleApps()
    private var ignoredPage = false
    private var forceEmpty = false
    private var forceCta = false
    private val inflater = LayoutInflater.from(root.context)
    private fun key(a: App) = org.json.JSONArray(listOf(a.id, a.version)).toString()
    init {
        // Legacy application-only preferences cannot identify a version; do not migrate them as permanent ignores.
        prefs.edit().remove("ignored").apply()
        root.findViewById<View>(R.id.noticeClose).setOnClickListener {
            forceCta = false; prefs.edit().putBoolean("ctaClosed", true).apply(); render()
        }
        root.findViewById<View>(R.id.allAction).setOnClickListener {
            if (ignoredPage) { ignored.clear(); save() }
            else {
                val pending = candidates()
                if (pending.any { taskStates[key(it)] == "downloading" }) pending.forEach { pause(it) }
                else pending.forEach { start(it) }
            }
            render()
        }
        render(); renderShelves()
    }
    private fun candidates() = apps.filter { key(it) !in ignored && taskStates[key(it)] != "installed" }
    private fun save() { prefs.edit().putStringSet("ignoredVersions", ignored.toSet()).apply() }
    fun submit(data: List<App>) {
        apps = data.distinctBy { it.id }
        ignored.removeAll { saved ->
            val old = org.json.JSONArray(saved)
            apps.any { it.id == old.getString(0) && key(it) != saved }
        }
        save(); render()
    }
    fun showIgnored(value: Boolean) { ignoredPage = value; expanded.clear(); descriptions.clear(); render() }
    fun showEmpty(value: Boolean) { forceEmpty = value; render() }
    fun showCta(value: Boolean) { forceCta = value; render() }
    // Host supplies real service results; callbacks never imply successful installation.
    fun setTaskState(id: String, state: String, progress: Int = 0) {
        apps.find { it.id == id }?.let { taskStates[key(it)] = state; taskProgress[key(it)] = progress.coerceIn(0, 100) }
        render()
    }
    private fun start(a: App) {
        if (taskStates[key(a)] !in listOf("downloading", "installing", "installed")) {
            taskStates[key(a)] = "downloading"; onUpdate(a)
        }
    }
    private fun pause(a: App) {
        if (taskStates[key(a)] == "downloading") { taskStates[key(a)] = "paused"; onPause(a) }
    }
    private fun ignore(a: App) { ignored.add(key(a)); save(); render() }
    private fun restore(a: App) { ignored.remove(key(a)); save(); render() }
    private fun render() {
        val entries = if (forceEmpty && !ignoredPage) emptyList() else apps.filter {
            taskStates[key(it)] != "installed" && (if (ignoredPage) key(it) in ignored else key(it) !in ignored)
        }
        val ignoredCount = apps.count { key(it) in ignored }
        val columns = root.resources.getInteger(R.integer.delivery_columns)
        val host = root.findViewById<LinearLayout>(R.id.updateGrid); host.removeAllViews()
        root.findViewById<View>(R.id.updateHeading).visibility = View.GONE
        root.findViewById<View>(R.id.expandAll).visibility = View.GONE
        root.findViewById<View>(R.id.updateNotice).visibility = if (!ignoredPage && (forceCta || !prefs.getBoolean("ctaClosed", false))) View.VISIBLE else View.GONE
        root.findViewById<View>(R.id.updateEmpty).visibility = if (entries.isEmpty()) View.VISIBLE else View.GONE
        root.findViewById<TextView>(R.id.emptyTitle).text = if (ignoredPage) "暂无已忽略的更新" else "暂无待更新应用"
        root.findViewById<Button>(R.id.emptyAction).apply {
            visibility = if (ignoredPage) View.GONE else View.VISIBLE
            text = if (ignoredCount == 0) "更多应用" else "已忽略（$ignoredCount）"
            setTextColor(root.resources.getColor(if (ignoredCount == 0) R.color.ui_basic_text_1 else R.color.functional_green_6))
            setOnClickListener { if (ignoredCount == 0) onNavigate("featured") else showIgnored(true) }
        }
        root.findViewById<View>(R.id.updateShelves).visibility = if (ignoredPage) View.GONE else View.VISIBLE
        val groups = if (ignoredPage) listOf("ignored" to entries) else listOf("system", "recommended")
            .map { group -> group to entries.filter { it.group == group } }.filter { it.second.isNotEmpty() }
        val limit = (when (columns) { 1 -> 4; 2 -> 12; else -> 6 }) / maxOf(1, groups.size)
        groups.forEachIndexed { index, (group, records) ->
            if (records.isEmpty()) return@forEachIndexed
            val panel = inflater.inflate(R.layout.delivery_update_group, host, false)
            panel.findViewById<TextView>(R.id.groupTitle).apply {
                visibility = if (ignoredPage) View.GONE else View.VISIBLE
                text = (if (group == "system") "系统应用更新" else "推荐更新") + "（${records.size}）"
            }
            panel.findViewById<Button>(R.id.groupIgnored).apply {
                visibility = if (!ignoredPage && index == 0 && ignoredCount > 0) View.VISIBLE else View.GONE
                text = "已忽略（$ignoredCount）"; setOnClickListener { showIgnored(true) }
            }
            val grid = panel.findViewById<GridLayout>(R.id.groupGrid); grid.columnCount = columns
            val shown = if (ignoredPage || group in expanded) records else records.take(limit)
            shown.forEachIndexed { position, app ->
                val row = inflater.inflate(R.layout.delivery_update_item, grid, false)
                row.findViewById<ImageView>(R.id.appIcon).setImageResource(app.icon)
                row.findViewById<TextView>(R.id.appName).text = app.name
                row.findViewById<TextView>(R.id.appVersion).text = "新版本${app.version}"
                val description = row.findViewById<TextView>(R.id.appDescription)
                description.text = app.notes; description.maxLines = if (key(app) in descriptions) Int.MAX_VALUE else 1
                row.findViewById<Button>(R.id.appAction).apply {
                    text = if (ignoredPage) "取消忽略" else when (taskStates[key(app)]) {
                        "downloading" -> "${taskProgress[key(app)] ?: 0}%"; "paused" -> "继续"; "installing" -> "安装中"; else -> "更新"
                    }
                    setOnClickListener { if (ignoredPage) restore(app) else { if (taskStates[key(app)] == "downloading") pause(app) else start(app); render() } }
                }
                row.findViewById<View>(R.id.appExpandedActions).visibility = if (!ignoredPage && key(app) in descriptions) View.VISIBLE else View.GONE
                row.findViewById<View>(R.id.appIgnore).setOnClickListener { ignore(app) }
                row.findViewById<View>(R.id.appDescriptionTap).setOnClickListener {
                    if (columns > 1) showDeliveryDialog(root, R.layout.delivery_update_dialog) { card, dialog ->
                        card.findViewById<TextView>(R.id.dialogText).text = app.notes
                        card.findViewById<View>(R.id.dialogActions).visibility = if (ignoredPage) View.GONE else View.VISIBLE
                        card.findViewById<View>(R.id.dialogIgnore).setOnClickListener { ignore(app); dialog.dismiss() }
                    } else {
                        if (!descriptions.add(key(app))) descriptions.remove(key(app)); render()
                    }
                }
                val params = GridLayout.LayoutParams()
                params.width = 0; params.columnSpec = GridLayout.spec(position % columns, 1f); params.rowSpec = GridLayout.spec(position / columns)
                grid.addView(row, params)
            }
            panel.findViewById<Button>(R.id.groupExpand).apply {
                visibility = if (!ignoredPage && records.size > limit) View.VISIBLE else View.GONE
                text = if (group in expanded) "收起全部" else "展开全部"
                setOnClickListener { if (!expanded.add(group)) expanded.remove(group); render() }
            }
            host.addView(panel)
        }
        root.findViewById<View>(R.id.updateBottom).visibility = if (entries.isEmpty()) View.GONE else View.VISIBLE
        root.findViewById<Button>(R.id.allAction).text = if (ignoredPage) "全部取消忽略"
            else if (candidates().any { taskStates[key(it)] == "downloading" }) "暂停更新"
            else "一键更新（${candidates().sumOf { it.downloadMb }} MB）"
    }
    private fun renderShelves() {
        __SHELVES__
    }
    companion object { fun sampleApps() = listOf(__SAMPLES__) }
}
