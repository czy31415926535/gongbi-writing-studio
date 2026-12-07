using System;
using System.Diagnostics;
using System.IO;
using System.Net;
using System.Text;
using System.Threading;
using System.Windows.Forms;

internal static class GongbiLauncher
{
    private const string Url="http://127.0.0.1:39187/";
    [STAThread] private static void Main(string[] args)
    {
        try
        {
            bool checkOnly=args.Length==1&&args[0]=="--check";
            if(!Healthy())
            {
                string root=AppDomain.CurrentDomain.BaseDirectory;
                var entry=Path.Combine(root,"app","desktop","local.mjs");
                if(!File.Exists(entry)) throw new Exception("找不到本地服务入口。请将整个共笔文件夹保留在一起。");
                string node=FindNode();
                if(node==null) throw new Exception("未找到 Node.js。请安装 Node.js 20 或更新版本后再打开共笔。");
                var start=new ProcessStartInfo(node,"\""+entry+"\"");
                start.CreateNoWindow=true;start.UseShellExecute=false;start.WorkingDirectory=Path.GetDirectoryName(entry);
                using(var child=Process.Start(start))
                {
                    bool ready=false;
                    for(int i=0;i<45;i++){if(Healthy()){ready=true;break;}if(child.HasExited)break;Thread.Sleep(200);}
                    if(!ready) throw new Exception("本地服务未能启动。若共笔旧版正在运行，请先在旧版的 DeepSeek 设置中选择「退出本地服务」，再打开新版。不会自动关闭其他程序。");
                }
            }
            if(checkOnly)return;
            string edge=FindEdge();
            if(edge!=null)Process.Start(new ProcessStartInfo(edge,"--app="+Url){UseShellExecute=false});
            else Process.Start(new ProcessStartInfo(Url){UseShellExecute=true});
        }
        catch(Exception ex)
        {
            Environment.ExitCode=1;
            if(args.Length==0||args[0]!="--check") MessageBox.Show(ex.Message,"共笔",MessageBoxButtons.OK,MessageBoxIcon.Warning);
        }
    }
    private static bool Healthy()
    {
        try{
            var r=(HttpWebRequest)WebRequest.Create(Url+"_gongbi-health");
            r.Proxy=null;r.Timeout=350;r.ReadWriteTimeout=350;r.AllowAutoRedirect=false;
            using(var resp=r.GetResponse())using(var reader=new StreamReader(resp.GetResponseStream(),Encoding.UTF8))return reader.ReadToEnd()=="GONGBI_LOCAL_V21";
        }catch{return false;}
    }
    private static string FindNode()
    {
        return First(new string[]{Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"Programs","nodejs","node.exe"),Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles),"nodejs","node.exe"),Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFilesX86),"nodejs","node.exe")});
    }
    private static string FindEdge()
    {
        return First(new string[]{Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFilesX86),"Microsoft","Edge","Application","msedge.exe"),Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles),"Microsoft","Edge","Application","msedge.exe")});
    }
    private static string First(string[] paths){foreach(string path in paths)if(File.Exists(path))return path;return null;}
}
