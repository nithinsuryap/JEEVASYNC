package com.jeevasync.task;

import java.time.Clock;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class TaskConfiguration {

    @Bean
    Clock taskClock() {
        return Clock.systemUTC();
    }
}
