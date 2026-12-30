package com.qurani.smartlock.app;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import org.json.JSONException;

@CapacitorPlugin(name = "QuraniWidgets")
public class QuraniWidgetsPlugin extends Plugin {
    @PluginMethod
    public void syncState(PluginCall call) {
        JSObject payload = call.getObject("payload");
        if (payload == null) {
            call.reject("Missing payload");
            return;
        }
        WidgetDataStore.saveFromJson(getContext(), payload.toString());
        call.resolve();
    }

    @PluginMethod
    public void consumePendingState(PluginCall call) {
        try {
            call.resolve(new JSObject(WidgetDataStore.consumePendingJson(getContext())));
        } catch (JSONException e) {
            call.reject("Unable to read widget state", e);
        }
    }
}
