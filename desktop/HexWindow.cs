using System;
using System.IO;
using System.Drawing;
using System.Windows.Forms;
using System.Threading.Tasks;
using System.Runtime.InteropServices;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

internal sealed class HexWindow : Form {
    const string Origin = "https://hex.onetruepath.chatgpt.site";
    readonly string assets = Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "game") + Path.DirectorySeparatorChar;
    readonly WebView2 game = new WebView2();
    readonly string check;
    readonly string scratch;
    int resumeStage;
    bool fullscreen;
    FormWindowState previous;
    [DllImport("user32.dll")] static extern bool SetProcessDPIAware();

    [STAThread] static void Main(string[] args) {
        SetProcessDPIAware();
        Application.EnableVisualStyles();
        Application.SetCompatibleTextRenderingDefault(false);
        Application.Run(new HexWindow(args.Length == 2 && args[0] == "--check" ? args[1] : null));
    }
    HexWindow(string test) {
        check = test;
        scratch = Path.Combine(Path.GetTempPath(), "HEX-check-" + System.Diagnostics.Process.GetCurrentProcess().Id);
        Text = "HEX Tactics";
        Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath);
        BackColor = Color.FromArgb(21,32,41);
        MinimumSize = new Size(1000,680);
        ClientSize = new Size(1366,768);
        StartPosition = FormStartPosition.CenterScreen;
        if(check == null) WindowState = FormWindowState.Maximized;
        else { Opacity = 0.01; ShowInTaskbar = false; }
        game.Dock = DockStyle.Fill;
        game.DefaultBackgroundColor = BackColor;
        game.CreationProperties = new CoreWebView2CreationProperties {
            UserDataFolder = check == null ? Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"HexTacticsProfile") : scratch
        };
        Controls.Add(game);
        Shown += Boot;
    }
    void Fail(Exception ex) {
        if(check != null) File.WriteAllText(scratch + ".txt", ex.ToString());
        else MessageBox.Show(this, ex.Message + "\nCheck the WebView2 Runtime and game files.", Text);
        Environment.ExitCode = 1;
        Close();
    }
    async void Boot(object sender, EventArgs e) {
        try {
            await game.EnsureCoreWebView2Async(null);
            var core = game.CoreWebView2;
            core.Settings.AreDefaultContextMenusEnabled = false;
            core.Settings.AreDevToolsEnabled = false;
            core.Settings.IsStatusBarEnabled = false;
            core.Settings.IsSwipeNavigationEnabled = false;
            core.Settings.IsWebMessageEnabled = false;
            core.Settings.AreHostObjectsAllowed = false;
            core.Settings.IsGeneralAutofillEnabled = false;
            core.NewWindowRequested += (s,a) => { a.Handled=true; };
            core.NavigationStarting += (s,a) => {
                if(!a.Uri.StartsWith(Origin + "/", StringComparison.OrdinalIgnoreCase)) a.Cancel=true;
            };
            core.AddWebResourceRequestedFilter("*",CoreWebView2WebResourceContext.All);
            core.WebResourceRequested += Request;
            game.KeyDown += (s,a) => {
                if(a.KeyCode == Keys.F11) {
                    a.Handled = true;
                    if(!fullscreen) previous = WindowState;
                    WindowState = FormWindowState.Normal;
                    FormBorderStyle = fullscreen ? FormBorderStyle.Sizable : FormBorderStyle.None;
                    WindowState = fullscreen ? previous : FormWindowState.Maximized;
                    fullscreen = !fullscreen;
                }
            };
            if(check != null) core.NavigationCompleted += Verify;
            string mode=check=="story"?"/story":check=="fight"?"/fight":check=="arena"?"/skirmish":check=="practice"?"/practice":check=="saves"?"/saves":null;
            core.Navigate(Origin + (mode ?? (check=="friends" ? "/tower?play=friends" : check=="resume" || check == "turn" || check == "hero" || check == "guide" || check == "play" || check=="aim" || check=="ready" || check=="review" || check=="impact" || check=="hover" || check=="scout" || check=="climb" || check=="casthero" ? "/tower" : "/")));
            game.Focus();
        } catch(Exception ex) { Fail(ex); }
    }
    void Request(object sender,CoreWebView2WebResourceRequestedEventArgs a) {
        var env = game.CoreWebView2.Environment;
        var uri = new Uri(a.Request.Uri);
        if(uri.Scheme == "data" || uri.Scheme == "blob") return;
        bool ours = uri.GetLeftPart(UriPartial.Authority) == Origin;
        string path = Uri.UnescapeDataString(uri.AbsolutePath);
        bool page = path == "/" || path == "/tower" || path == "/saves" || path == "/fight" ||
                    path == "/practice" || path == "/story" || path == "/skirmish";
        if(ours && a.Request.Method == "GET" && !path.Contains(":") && !path.Contains("\\") && !path.Contains("..") && path.IndexOfAny(Path.GetInvalidPathChars()) < 0) {
            var key = page ? "index.html" : path.TrimStart('/').Replace('/',Path.DirectorySeparatorChar);
            string file = assets + key;
            if(File.Exists(file)) {
                string type;
                switch(Path.GetExtension(file).ToLowerInvariant()) {
                    case ".html":type="text/html; charset=utf-8";break;
                    case ".js":type="text/javascript; charset=utf-8";break;
                    case ".css":type="text/css; charset=utf-8";break;
                    case ".png":type="image/png";break;
                    case ".svg":type="image/svg+xml";break;
                    case ".webp":type="image/webp";break;
                    case ".woff2":type="font/woff2";break;
                    case ".woff":type="font/woff";break;
                    case ".ttf":type="font/ttf";break;
                    case ".json":type="application/json";break;
                    default:type="application/octet-stream";break;
                }
                a.Response = env.CreateWebResourceResponse(new MemoryStream(File.ReadAllBytes(file)),200,"OK","Content-Type: " + type + "\r\nCache-Control: no-store");
                return;
            }
        }
        // Online rooms share the service and invite URLs with the web client. Checks never use a network.
        if(check == null && ours && (path.StartsWith("/api/") || path.StartsWith("/_next/") || path.StartsWith("/v16"))) return;
        a.Response = env.CreateWebResourceResponse(new MemoryStream(),404,"Unavailable","Content-Type: text/plain");
    }
    // WebView2 navigation can finish before the client has restored the run.
    // Wait for the specific state before clicking and before asserting a saved move.
    async Task WaitForCheck(string condition,string message) {
        for(int i=0;i<80;i++) {
            if(await game.CoreWebView2.ExecuteScriptAsync("!!("+condition+")")=="true") return;
            await Task.Delay(125);
        }
        throw new Exception(message);
    }
    const string HasDraftMove = "document.querySelector('.fx-order') && document.querySelector('.fs-energy strong')?.textContent==='5 AP'";
    async void Verify(object sender,CoreWebView2NavigationCompletedEventArgs e) {
        try {
            var core=game.CoreWebView2;
            await Task.Delay(1300);
            if(check=="camera") {
                // In the isolated QA build, the game waits for each capture before
                // dispatching the next gesture. The normal entry point has no fixture.
                for (int i=0; i<700; i++) {
                    string value=await core.ExecuteScriptAsync("document.body.dataset.cameraFrame || ''");
                    string frame=value.Trim('"');
                    if(frame=="complete") break;
                    if(frame=="failed" || i==699) { Environment.ExitCode=3; break; }
                    if(frame=="ridge" || frame=="area" || frame=="aim-ridge" || frame=="review-aim" || frame=="enemy-ridge" || frame=="flight" || frame=="intercept" || frame=="regroup" || frame=="split" || frame=="answer" || frame=="lane" || frame=="report-pair" || frame=="intel" || frame=="target" || frame=="assist" || frame=="lobby" || frame=="duo" || frame=="switch" || frame=="prize" || frame=="compare" || frame=="stay" || frame=="range" || frame=="view" || frame=="rivals" || frame=="hud" || frame=="route-party" || frame=="route-known" || frame=="route" || frame=="zoom" || frame=="orders" || frame=="move" || frame=="cast" || frame=="impact" || frame=="settle" || frame=="manual" || frame=="tip" || frame=="scouted" || frame=="advanced" || frame=="pair" || frame=="pair-ready" || frame=="setup" || frame=="mix" || frame=="worldseed" || frame=="teams" || frame=="ground" || frame=="fields" || frame=="howto" || frame=="packed" || frame=="atlas" || frame=="readout" || frame=="overview" || frame=="chain" || frame=="carrier" || frame=="clash" || frame=="joined" || frame=="launch" || frame=="guarded" || frame=="plan-detail" || frame=="plan-eight" || frame=="plan-locked" || frame=="plan-clash") {
                        using(var f=File.Create(scratch+"-"+frame+".png")) await core.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,f);
                        await core.ExecuteScriptAsync("document.body.dataset.cameraFrame=''");
                    }
                    await Task.Delay(100);
                }
                var log=await core.ExecuteScriptAsync("document.body.dataset.cameraLog || 'No camera check bundle'");
                File.WriteAllText(scratch+".txt",log);
                Close();
                return;
            }
            if(check=="modes"){
                await core.ExecuteScriptAsync("document.querySelector('.mt-links button')?.click()");
                await Task.Delay(350);
                if(await core.ExecuteScriptAsync("!!document.querySelector('.mt-other button')")!="true")Environment.ExitCode=5;
            }
            if(check=="friends" && await core.ExecuteScriptAsync("document.querySelector('.ct-join button.t22-primary')?.textContent==='Create lobby'")!="true")Environment.ExitCode=5;
            if(check=="resume" && resumeStage==1) {
                await WaitForCheck("document.querySelector('.mt-start')?.textContent.includes('Resume solo')","Missing solo resume");
                resumeStage=2;
                await core.ExecuteScriptAsync("document.querySelector('.mt-start').click()");
                return;
            }
            if(check=="resume" && resumeStage==2) {
                await WaitForCheck(HasDraftMove,"Resume lost the move");
            }
            if((check=="resume" && resumeStage==0) || check=="turn" || check=="guide" || check=="play" || check=="aim" || check=="ready" || check=="review" || check=="impact" || check=="hover" || check=="scout" || check=="climb") {
                if(check=="resume") await WaitForCheck("document.querySelector('button[type=submit].t22-primary')","Missing Tower start");
                await core.ExecuteScriptAsync(@"(()=>{let input=document.querySelector('[aria-label=""Tower seed""]');
                if(!input)return;Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(input,'FIRE');
                input.dispatchEvent(new Event('input',{bubbles:true}));})()");
                await Task.Delay(150);
                await core.ExecuteScriptAsync("document.querySelector('button[type=submit].t22-primary')?.click()");
                await Task.Delay(1500);
                if(check=="resume"){
                    await WaitForCheck("document.querySelector('.tc-example')","Missing opening move");
                    await core.ExecuteScriptAsync("document.querySelector('.tc-example').click()");
                    await WaitForCheck(HasDraftMove,"No draft move before returning home");
                    await Task.Delay(500);
                    resumeStage=1;
                    core.Navigate(Origin + "/");
                    return;
                }
            }
            if(check=="hero" || check=="casthero")
                await WaitForCheck("document.querySelector('.fs-actor .pf-champion[data-animation-ready=true]')?.dataset.cellSize==='200'","Missing high resolution portrait");
            if(check=="mix" || check=="shared" || check=="casthero") {
                await core.ExecuteScriptAsync(check=="casthero" ? "document.querySelector('.fs-actor')?.click()" : "document.querySelector('.fs-combine')?.click()");
                if(check=="shared") {
                    await Task.Delay(250);
                    await core.ExecuteScriptAsync("document.querySelector('.fs-example button:last-child')?.click()");
                }
                if(check=="casthero") await WaitForCheck("document.querySelector('.hx-sample .hx-flash-frames')","Missing cast preview");
                await Task.Delay(check=="casthero"?650:1000);
                if(check!="casthero" && await core.ExecuteScriptAsync("!!document.querySelector('.fs-example [role=status]') && document.querySelector('.fs-example').getBoundingClientRect().bottom<=innerHeight+1")!="true")Environment.ExitCode=8;
            }
            if(check=="climb"){
                // Only synthetic clicks in this isolated --check profile. Wait for
                // the UI at each stage, including the second round and reward.
                for(int i=0;i<80;i++){
                    var stage = await core.ExecuteScriptAsync(@"(()=>{
                      if(document.querySelector('.trm-node[data-current=true]'))return 'map';
                      const visible=b=>!b.disabled&&b.getClientRects().length;
                      const choices=document.querySelectorAll('.tc-example,.tc-play,.playback-v44 button:last-child,.c20-review-actions .s18-primary,.th-prizes .t22-primary');
                      const b=[...choices].find(visible);
                      if(b)b.click();
                      return 'climbing';
                    })()");
                    if(stage.Contains("map"))break;
                    await Task.Delay(480);
                }
                await Task.Delay(550);
                string ok=await core.ExecuteScriptAsync(@"(()=>{
                  const button=document.querySelector('.trp43-enter'), chart=document.querySelector('.trm-chart');
                  return !!button&&!!chart&&button.getBoundingClientRect().bottom<=innerHeight+1&&chart.scrollWidth<=chart.clientWidth+2;
                })()");
                if(ok!="true")Environment.ExitCode=7;
            }
            if(check=="scout") {
                await core.ExecuteScriptAsync("document.querySelector('.ff-rivals')?.click()");
                await Task.Delay(180);
                await core.ExecuteScriptAsync("document.querySelector('.fs-intel[data-revealed=true]')?.click()");
                await Task.Delay(450);
                string ok=await core.ExecuteScriptAsync("!!document.querySelector('.fs-intel[data-scout=known][data-revealed=true]')&&document.querySelector('.fs-energy strong')?.textContent==='6 AP'&&!!document.querySelector('.tc-example')");
                if(ok!="true")Environment.ExitCode=4;
            }
            if(check=="guide") {
                await core.ExecuteScriptAsync("document.querySelector('.ff-menu summary')?.click()");
                await Task.Delay(180);
                await core.ExecuteScriptAsync("document.querySelector('.cr-open')?.click()");
                await Task.Delay(750);
                await core.ExecuteScriptAsync("document.querySelectorAll('.hx-guide button')[6]?.click()");
                await Task.Delay(400);
            }
            if(check=="aim" || check=="ready" || check=="review" || check=="impact" || check=="hover") {
                int steps=check=="aim" || check=="hover"?1:check=="ready"?2:3;
                for(int i=0;i<steps;i++){
                    await core.ExecuteScriptAsync("document.querySelector('.tc-example:not([disabled]),.tc-play:not([disabled])')?.click()");
                    await Task.Delay(580);
                }
                if(check=="hover"){
                    await core.ExecuteScriptAsync("document.querySelector('.px-cell-hit[aria-label*=Steezo]')?.dispatchEvent(new PointerEvent('pointerover',{pointerType:'mouse',bubbles:true}))");
                    await Task.Delay(380);
                }
                if(check=="impact")await Task.Delay(4150);
                if(check=="review")await Task.Delay(7350);
            }
            if(check=="play") {
                for(int i=0;i<5;i++){
                    await core.ExecuteScriptAsync(@"(()=>{let b=document.querySelector('.tc-example:not([disabled]),.tc-play:not([disabled])'); if(b)b.click()})()");
                    await Task.Delay(i==2?5000:600);
                }
            }
            if(check=="arena" && await core.ExecuteScriptAsync(@"(()=>{
                const kits=[...document.querySelectorAll('.s18-company-tabs .s18-kit-icons')];
                return kits.length>0&&kits.every(kit=>{
                    const bounds=kit.closest('button').getBoundingClientRect();
                    return kit.children.length>0&&[...kit.children].every(icon=>{
                        const r=icon.getBoundingClientRect();
                        return r.height>0&&r.top>=bounds.top&&r.bottom<=bounds.bottom;
                    });
                });
            })()")!="true") Environment.ExitCode=9;
            var result=await core.ExecuteScriptAsync(@"({width:innerWidth,height:innerHeight,view:document.querySelector('.px-battlefield')?.getAttribute('viewBox'),overflow:document.documentElement.scrollWidth>innerWidth+2,text:document.body.innerText.slice(0,600),hp:document.querySelectorAll('.px-bars').length,images:[...document.images].filter(i=>i.complete&&!i.naturalWidth).length})");
            File.WriteAllText(scratch+".txt",result);
            using(var file=File.Create(scratch+".png")) await core.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,file);
            if(!e.IsSuccess || result.Contains("\"text\":\"\"")) Environment.ExitCode=2;
            Close();
        } catch(Exception ex){ Fail(ex); }
    }
}
