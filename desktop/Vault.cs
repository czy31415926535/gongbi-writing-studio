using System;
using System.Security.Cryptography;
using System.Text;

internal static class GongbiVault
{
    private static int Main(string[] args)
    {
        if(args.Length!=1||(args[0]!="encrypt"&&args[0]!="decrypt"))return 2;
        byte[] clear=null, encrypted=null;
        try
        {
            Console.InputEncoding=new UTF8Encoding(false);
            Console.OutputEncoding=new UTF8Encoding(false);
            string input=Console.In.ReadToEnd();
            byte[] purpose=Encoding.ASCII.GetBytes("Gongbi.Windows.DeepSeek.v1");
            if(args[0]=="encrypt")
            {
                if(input.Length==0||input.Length>28000)return 2;
                clear=Encoding.UTF8.GetBytes(input);
                encrypted=ProtectedData.Protect(clear,purpose,DataProtectionScope.CurrentUser);
                Console.Out.Write(BitConverter.ToString(encrypted).Replace("-", ""));
            }
            else
            {
                if(input.Length<70||input.Length>100000||input.Length%2!=0)return 2;
                encrypted=new byte[input.Length/2];
                for(int i=0;i<encrypted.Length;i++)encrypted[i]=Convert.ToByte(input.Substring(i*2,2),16);
                clear=ProtectedData.Unprotect(encrypted,purpose,DataProtectionScope.CurrentUser);
                Console.Out.Write(Encoding.UTF8.GetString(clear));
            }
            return 0;
        }
        catch{return 1;}
        finally{if(clear!=null)Array.Clear(clear,0,clear.Length);if(encrypted!=null)Array.Clear(encrypted,0,encrypted.Length);}
    }
}
