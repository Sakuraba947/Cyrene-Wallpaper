// The only audio source is the user's fixed, local vocal track.
using System;
using System.Drawing;
using System.IO;
using System.Windows.Media;
using System.Net;
using System.Net.Sockets;
using System.Text;
using System.Threading;
using System.Windows.Forms;
using Microsoft.Win32;
using Timer = System.Threading.Timer;

internal static class CyreneReminder {
    const int Port = 47381;
    const string Host = "127.0.0.1:47381";
    static readonly object Gate = new object();
    static readonly string Folder = AppDomain.CurrentDomain.BaseDirectory;
    static readonly string State = Path.Combine(Folder, "timer.txt");
    static readonly string Receipt = Path.Combine(Folder, "last-reminder.txt");
    static readonly Timer Alarm = new Timer(Tick, null, Timeout.Infinite, Timeout.Infinite);
    static readonly TcpListener Server = new TcpListener(IPAddress.Loopback, Port);
    static NotifyIcon icon;
    static string route;
    static readonly string Track=Path.Combine(Folder,"alert.mp3");
    static Control ui;
    static MediaPlayer player;
    static long due, played, ringing, playing, start, failed;
    static readonly string Handoff=Path.Combine(Folder,"handoff.txt");
    static long returned,returnPos,returnAt;
    static int returnFade;
    static bool fadingOut;
    static int volume,offset;
    static bool fade;
    static System.Windows.Forms.Timer ramp;
    static int rampEpoch;
    static bool paused;
    static long Now {get {return DateTimeOffset.UtcNow.ToUnixTimeMilliseconds();}}
    static void Record(string file,string content){
        try {File.WriteAllText(file,content,Encoding.ASCII);} catch(IOException){} catch(UnauthorizedAccessException){}
    }
    static void Store(){
        Record(State,due+" "+volume+" "+(paused?1:0)+" "+played+" "+ringing+" "+offset+" "+(fade?1:0));
    }
    static string ReturnCode(){
        return "at/"+returnPos+"/"+returnAt+"/"+returned+"/"+returnFade;
    }
    static void RestoreReturn(){
        if(!File.Exists(Handoff))return;
        try{
            string[] parts=File.ReadAllText(Handoff).Trim().Split(' ');
            long id,pos,at;int duration;
            if(parts.Length!=4||!long.TryParse(parts[0],out id)||id<=0||id!=played||
                !long.TryParse(parts[1],out pos)||pos<0||pos>=187500||
                !long.TryParse(parts[2],out at)||at<=0||!int.TryParse(parts[3],out duration)||
                (duration!=0&&duration!=1500)||due!=0)return;
            returned=id;returnPos=pos;returnAt=at;returnFade=duration;
            if(ringing==id){ringing=0;Store();}
        }catch(IOException){}catch(UnauthorizedAccessException){}
    }
    static void Restore(){
        try {
            string[] a=File.ReadAllText(State).Trim().Split(' ');
            long time,done,alert;int vol;
            if(a.Length>=4&&long.TryParse(a[0],out time)&&int.TryParse(a[1],out vol)&&long.TryParse(a[3],out done)
                &&vol>0&&vol<=100&&time>=0&&time<253402300800000L){
                played=done;
                if(a.Length>=7){
                    int pos;
                    if(int.TryParse(a[5],out pos)&&pos>=0&&pos<187500)offset=pos;
                    fade=a[6]=="1";
                }
                if(a.Length>=5&&time==0&&long.TryParse(a[4],out alert)&&alert>0&&alert==done){
                    ringing=alert;volume=vol;
                }
                if(time>0&&time>Now-300000&&time!=done){due=time;volume=vol;paused=a[2]=="1";}
            }
        }catch(IOException){}catch(UnauthorizedAccessException){}
    }
    static void Schedule(){
        long wait=due-Now;
        Alarm.Change(due==0?Timeout.Infinite:(int)Math.Max(1L,Math.Min(30000L,wait)),Timeout.Infinite);
    }
    static void Ramp(double target,bool smooth,bool stop){
        int epoch=++rampEpoch;
        fadingOut=stop&&smooth;
        if(ramp!=null){ramp.Stop();ramp.Dispose();ramp=null;}
        if(!smooth){player.Volume=target;if(stop)player.Stop();return;}
        double from=player.Volume;
        long begin=Now;
        ramp=new System.Windows.Forms.Timer{Interval=20};
        ramp.Tick+=(sender,args)=>{
            if(epoch!=rampEpoch)return;
            double k=Math.Min(1.0,Math.Max(0,(Now-begin)/1500.0));
            player.Volume=Math.Max(0,Math.Min(1,from+(target-from)*k*k*(3-2*k)));
            if(k>=1){
                ramp.Stop();ramp.Dispose();ramp=null;
                fadingOut=false;
                if(stop)player.Stop();
            }
        };
        ramp.Start();
    }
    static string Release(long time,bool smooth){
        lock(Gate){
            if(time==returned)return ReturnCode();
            if(time!=ringing)return "cleared";
            long pos=playing==time?(long)player.Position.TotalMilliseconds:offset,now=Now;
            // Both paired files have a silent tail from 186s through the
            // 187.5s loop. Let only the instrumental cross that boundary.
            if(pos>=186000)smooth=false;
            returned=time;returnPos=pos%187500;returnAt=now;returnFade=smooth?1500:0;
            Record(Handoff,time+" "+returnPos+" "+now+" "+returnFade);
            ringing=0;playing=0;Store();
            Ramp(0,smooth,true);
            Record(Receipt,"ack "+time+" "+start+" "+now+" "+returnPos+" "+returnFade);
            return ReturnCode();
        }
    }
    static string Position(long time){
        lock(Gate){
            if(time==returned)return ReturnCode();
            if(time!=ringing||time!=playing)return "none";
            return "at/"+((long)player.Position.TotalMilliseconds%187500)+"/"+Now;
        }
    }
    // One player owns the entire alert across fullscreen, restore and replay.
    static void UpdateAudio(){
        ui.BeginInvoke((Action)(()=>{
            lock(Gate){
                if(playing!=0&&playing!=ringing){
                    Ramp(0,false,true);
                    Record(Receipt,"ack "+playing+" "+start+" "+Now);
                    playing=0;
                }
                if(ringing==0)return;
                if(playing==ringing){Ramp(volume/100.0,false,false);return;}
                playing=ringing;start=Now;
                player.Position=TimeSpan.FromMilliseconds(offset);
                player.Volume=fade?0:volume/100.0;
                player.Play();
                Ramp(volume/100.0,fade,false);
                Record(Receipt,"playing "+playing+" "+start+" "+Now);
            }
        }));
    }
    static void Ring(){
        if(due==0)return;
        played=ringing=due;due=0;Store();Schedule();UpdateAudio();
    }
    static void Tick(object unused){
        lock(Gate){
            if(due==0)return;
            if(Now<due){Schedule();return;}
            Ring();
        }
    }
    static string Command(string command,long time,int vol){
        if(time<=0||time>=253402300800000L||vol<0||vol>100)return "invalid";
        if(command=="release")return (string)ui.Invoke((Func<string>)(()=>Release(time,vol==1)));
        if(command=="position")return (string)ui.Invoke((Func<string>)(()=>Position(time)));
        lock(Gate){
            if(command=="current")return (ringing!=0?ringing:due).ToString();
            if(command=="resume")return returned!=0&&due==0&&ringing==0?ReturnCode():"none";
            if(command=="received"){
                if(time==returned){
                    Record(Receipt,"resumed "+time+" "+returnAt+" "+Now+" "+returnPos+" "+returnFade);
                    returned=0;Record(Handoff,"");
                }
                return "cleared";
            }
            if(command=="claim"||command=="check"){
                if(time==due&&Now>=due)Ring();
                if(time==ringing){
                    if(vol>0&&vol!=volume){volume=vol;Store();UpdateAudio();}
                    return "playing";
                }
                if(time==failed)return "local";
                if(time==played)return "played";
                if(due==time)return "armed";
                return "local";
            }
            if(command=="cancel"||command=="ack"){
                if(due==time){due=0;Schedule();Store();}
                if(ringing==time){ringing=0;Store();UpdateAudio();}
                return "cleared";
            }
            int pos=0;bool smooth=false;
            if(command.Contains("~")){
                var cue=command.Split('~');
                if(cue.Length!=3||(cue[1]!="0"&&cue[1]!="1")||!int.TryParse(cue[2],out pos)||pos<0||pos>=187500)return "invalid";
                command=cue[0];smooth=cue[1]=="1";
            }
            if(command!="arm"&&command!="sleep")return "invalid";
            if(time==played)return "played";
            if(ringing!=0)return "busy";
            if(time<=Now||vol==0)return "expired";
            if(returned!=0){returned=0;Record(Handoff,"");}
            if(due!=time||volume!=vol||paused!=(command=="sleep")||offset!=pos||fade!=smooth){
                due=time;volume=vol;paused=command=="sleep";offset=pos;fade=smooth;Schedule();Store();
            }
            return "armed";
        }
    }
    // A strictly local, fixed-purpose endpoint. No user-supplied path,
    // command, file, executable or audio is ever opened by a request.
    static void Request(TcpClient client){
        using(client){
            client.ReceiveTimeout=1200;client.SendTimeout=1200;
            try{
                var stream=client.GetStream();
                var buf=new byte[4096];int size=0;string header="";
                do{
                    int read=stream.Read(buf,size,buf.Length-size);
                    if(read<=0)return;size+=read;
                    header=Encoding.ASCII.GetString(buf,0,size);
                }while(size<buf.Length&&!header.Contains("\r\n\r\n"));
                if(!header.Contains("\r\n\r\n"))return;
                string[] lines=header.Split(new[]{"\r\n"},StringSplitOptions.None);
                string[] req=lines[0].Split(' ');
                if(req.Length!=3||!req[1].StartsWith(route,StringComparison.Ordinal))return;
                bool host=false;
                foreach(string line in lines){
                    if(line.Equals("Host: "+Host,StringComparison.OrdinalIgnoreCase))host=true;
                }
                if(!host)return;
                string result="";
                if(req[0]=="POST"){
                    string[] fields=req[1].Substring(route.Length).Split('/');
                    long time;int vol;
                    if(fields.Length!=3||!long.TryParse(fields[1],out time)||!int.TryParse(fields[2],out vol))return;
                    result=Command(fields[0],time,vol);
                }else if(req[0]!="OPTIONS")return;
                var output=Encoding.ASCII.GetBytes("HTTP/1.1 200 OK\r\nConnection: close\r\nContent-Type: text/plain\r\nCache-Control: no-store\r\nAccess-Control-Allow-Origin: *\r\nAccess-Control-Allow-Methods: POST, OPTIONS\r\nAccess-Control-Allow-Private-Network: true\r\nContent-Length: "+result.Length+"\r\n\r\n"+result);
                stream.Write(output,0,output.Length);
            }catch(IOException){}catch(SocketException){}catch(ObjectDisposedException){}
        }
    }
    static void Listen(){
        try{
            while(true){
                TcpClient c=Server.AcceptTcpClient();
                ThreadPool.QueueUserWorkItem(x=>Request((TcpClient)x),c);
            }
        }catch(SocketException){}catch(ObjectDisposedException){}
    }
    [STAThread] static void Main(){
        try{
            string key=File.ReadAllText(Path.Combine(Folder,"local.key")).Trim();
            if(!System.Text.RegularExpressions.Regex.IsMatch(key,"^[a-f0-9]{48}$"))return;
            route="/cyrene/"+key+"/";
            if(!File.Exists(Track))return;
            Server.ExclusiveAddressUse=true;Server.Start(8);
        }catch(Exception){return;}
        Restore();
        RestoreReturn();
        Application.EnableVisualStyles();
        ui=new Control();
        IntPtr handle=ui.Handle;
        player=new MediaPlayer();
        player.MediaEnded+=(sender,args)=>{
            lock(Gate)if((playing!=0&&ringing==playing)||fadingOut){
                player.Position=TimeSpan.Zero;
                player.Play();
            }
        };
        player.MediaFailed+=(sender,args)=>{
            lock(Gate){
                failed=ringing;
                Record(Receipt,"failed "+ringing+" "+start+" "+Now);
                playing=ringing=0;Store();
            }
        };
        player.Open(new Uri(Track));
        if(ringing!=0)UpdateAudio();
        var menu=new ContextMenuStrip();
        var title=menu.Items.Add("昔涟 · 全屏提醒");title.Enabled=false;
        var status=menu.Items.Add("等待倒计时");status.Enabled=false;
        var confirm=menu.Items.Add("我知道了 · 结束本次提醒");
        confirm.Click+=(sender,args)=>{lock(Gate)if(ringing!=0)Release(ringing,fade);};
        menu.Opening+=(sender,args)=>{
            confirm.Visible=ringing!=0;
            lock(Gate)status.Text=ringing!=0?"正在播放 TruE · 请在桌面表盘确认":due==0?"等待倒计时":"提醒时间  "+DateTimeOffset.FromUnixTimeMilliseconds(due).LocalDateTime.ToString("HH:mm:ss");
        };
        menu.Items.Add(new ToolStripSeparator());
        menu.Items.Add("退出本次提醒程序",null,(sender,args)=>Application.Exit());
        using(icon=new NotifyIcon()){
            icon.Icon=SystemIcons.Information;icon.Text="昔涟 · 全屏提醒";icon.ContextMenuStrip=menu;icon.Visible=true;
            SystemEvents.PowerModeChanged+=(sender,args)=>{if(args.Mode==PowerModes.Resume)lock(Gate)Schedule();};
            lock(Gate)Schedule();
            new Thread(Listen){IsBackground=true}.Start();
            try{Application.Run();}finally{icon.Visible=false;Server.Stop();player.Close();ui.Dispose();}
        }
    }
}
