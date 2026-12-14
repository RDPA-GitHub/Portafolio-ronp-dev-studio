package com.ronp.devstudio.modules.settings.infrastructure.adapter.in.web;

import com.ronp.devstudio.modules.settings.application.usecase.GetPublicSettings;
import java.time.Duration;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** Adaptador de entrada HTTP del módulo settings. */
@RestController
@RequestMapping("/api/v1/settings")
public class PublicSettingsController {

    private final GetPublicSettings getPublicSettings;

    public PublicSettingsController(GetPublicSettings getPublicSettings) {
        this.getPublicSettings = getPublicSettings;
    }

    @GetMapping("/public")
    public ResponseEntity<PublicSettingsResponse> publicSettings() {
        return ResponseEntity.ok()
                .cacheControl(CacheControl.maxAge(Duration.ofMinutes(5)).cachePublic())
                .body(PublicSettingsResponse.from(getPublicSettings.execute()));
    }
}
