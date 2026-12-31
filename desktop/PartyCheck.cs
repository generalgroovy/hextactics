// Test-only WebView host. Not a game entry point or part of the Windows archive.
// Profile names partition storage even though all clients visit the same origin.
using System;
using System.IO;
using System.Drawing;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

internal sealed class PartyCheck : Form {
    readonly Uri entry;
    readonly string scratch;
    [STAThread] static void Main(string[] args) {
        Uri root;
        if(args.Length!=2 || !Uri.TryCreate(args[0],UriKind.Absolute,out root) ||
            root.Scheme!="http" || root.Host!="127.0.0.1") throw new ArgumentException();
        Application.EnableVisualStyles();
        Application.Run(new PartyCheck(root, args[1]));
    }
    PartyCheck(Uri baseUri,string folder) {
        entry=baseUri; scratch=folder;
        ShowInTaskbar=false;
        Opacity=0.01;
        ClientSize=new Size(886,720);
        Shown+=Open;
        var guard=new Timer{Interval=600000};
        guard.Tick+=(s,e)=>{Environment.ExitCode=4; Close();};
        guard.Start();
    }
    async void Open(object sender,EventArgs eventArgs) {
        try {
            var options=new CoreWebView2EnvironmentOptions("--disable-gpu --force-prefers-reduced-motion");
            var env=await CoreWebView2Environment.CreateAsync(null,scratch,options);
            for(int i=0;i<8;i++){
                var name="Player"+i;
                var profile=env.CreateCoreWebView2ControllerOptions();
                profile.ProfileName=name;
                var view=new WebView2{Dock=DockStyle.Fill};
                Controls.Add(view);
                await view.EnsureCoreWebView2Async(env,profile);
                var core=view.CoreWebView2;
                if(core.Profile.ProfileName!=name)throw new Exception("Wrong client profile");
                core.Settings.AreHostObjectsAllowed=false;
                core.Settings.IsWebMessageEnabled=false;
                core.IsMuted=true;
                core.NewWindowRequested+=(s,e)=>{e.Handled=true;};
                core.NavigationStarting+=(s,e)=>{
                    var uri=new Uri(e.Uri);
                    if(uri.GetLeftPart(UriPartial.Authority)!=entry.GetLeftPart(UriPartial.Authority))e.Cancel=true;
                };
                core.Navigate(entry.AbsoluteUri+i);
            }
        } catch(Exception error) {
            File.WriteAllText(scratch+"-failure.txt",error.GetType().Name+" "+error.Message);
            Environment.ExitCode=3;Close();
        }
    }
}
