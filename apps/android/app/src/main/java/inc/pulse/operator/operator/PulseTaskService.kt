package inc.pulse.operator.operator
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.Service
import android.content.Intent
import android.os.Build
import android.os.IBinder
import androidx.core.app.NotificationCompat
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL
import kotlin.concurrent.thread
class PulseTaskService:Service(){
 @Volatile private var running=false;private var worker:Thread?=null
 override fun onBind(intent:Intent?):IBinder?=null
 override fun onStartCommand(intent:Intent?,flags:Int,startId:Int):Int{if(!running){running=true;startForeground(41,notification());worker=thread(name="pulse-task-queue"){pollLoop()}};return START_STICKY}
 override fun onDestroy(){running=false;worker?.interrupt();super.onDestroy()}
 private fun notification():Notification{val manager=getSystemService(NotificationManager::class.java);if(Build.VERSION.SDK_INT>=26)manager.createNotificationChannel(NotificationChannel("pulse_operator","Pulse task execution",NotificationManager.IMPORTANCE_LOW))
 return NotificationCompat.Builder(this,"pulse_operator").setSmallIcon(android.R.drawable.ic_menu_manage).setContentTitle("Pulse is active").setContentText("Waiting for approved actions").setOngoing(true).build()}
 private fun pollLoop(){while(running){try{val token=SecureTokenStore(this).read();val base=getSharedPreferences("pulse_config",MODE_PRIVATE).getString("api",null)
 if(token!=null&&!base.isNullOrBlank()){val data=request("$base/api/devices/tasks","GET",token,null);val action=data?.optJSONObject("action");if(action!=null)execute(action,base,token)}}catch(_:Exception){}
 try{Thread.sleep(6000)}catch(_:InterruptedException){break}}}
 private fun execute(action:JSONObject,base:String,token:String){val id=action.optString("id");val service=PulseAccessibilityService.active;val op=action.optString("operation");val params=action.optJSONObject("parameters")?:JSONObject()
 val result=if(service==null)JSONObject().put("ok",false).put("error","Enable Pulse screen interaction in Android Accessibility settings.") else service.execute(op,action.optString("package_name").takeIf{it.isNotBlank()},params)
 val success=result.optBoolean("ok",false) && result.optBoolean("verified",false);request("$base/api/devices/tasks","POST",token,JSONObject().put("actionId",id).put("status",if(success)"completed" else "failed").put("result",result))}
 private fun request(url:String,method:String,token:String,body:JSONObject?):JSONObject?{val c=URL(url).openConnection() as HttpURLConnection;c.requestMethod=method;c.connectTimeout=5000;c.readTimeout=8000;c.setRequestProperty("Authorization","Bearer $token");c.setRequestProperty("Accept","application/json")
 if(body!=null){c.doOutput=true;c.setRequestProperty("Content-Type","application/json");c.outputStream.use{it.write(body.toString().toByteArray())}}
 return try{val stream=if(c.responseCode in 200..299)c.inputStream else c.errorStream;JSONObject(stream?.bufferedReader()?.use{it.readText()}?:"{}")}finally{c.disconnect()}}
}
