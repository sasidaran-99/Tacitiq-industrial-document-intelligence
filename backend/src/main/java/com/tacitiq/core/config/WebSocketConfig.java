package com.tacitiq.core.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.messaging.simp.config.MessageBrokerRegistry;
import org.springframework.web.socket.config.annotation.EnableWebSocketMessageBroker;
import org.springframework.web.socket.config.annotation.StompEndpointRegistry;
import org.springframework.web.socket.config.annotation.WebSocketMessageBrokerConfigurer;

@Configuration
@EnableWebSocketMessageBroker
public class WebSocketConfig implements WebSocketMessageBrokerConfigurer {

    @org.springframework.beans.factory.annotation.Autowired
    private com.tacitiq.core.security.JwtTokenUtil tokens;
    @org.springframework.beans.factory.annotation.Autowired
    private com.tacitiq.modules.auth.service.UserDetailsServiceImpl users;
    @org.springframework.beans.factory.annotation.Value("${tacitiq.security.cors.allowed-origins}")
    private String origins;

    @Override
    public void configureClientInboundChannel(org.springframework.messaging.simp.config.ChannelRegistration channel){
        channel.interceptors(new org.springframework.messaging.support.ChannelInterceptor(){
            @Override public org.springframework.messaging.Message<?> preSend(
                    org.springframework.messaging.Message<?> message,org.springframework.messaging.MessageChannel ignored){
                var frame=org.springframework.messaging.support.MessageHeaderAccessor.getAccessor(message,
                    org.springframework.messaging.simp.stomp.StompHeaderAccessor.class);
                if(frame==null || frame.getCommand()==null)return message;
                switch(frame.getCommand()){
                    case CONNECT,STOMP -> {
                        String auth=frame.getFirstNativeHeader("Authorization");
                        if(auth==null || !auth.startsWith("Bearer "))return null;
                        String jwt=auth.substring(7);
                        try{
                            var user=users.loadUserByUsername(tokens.getUsernameFromToken(jwt));
                            if(!tokens.validateToken(jwt,user) || user.getAuthorities().stream().noneMatch(a->
                                 a.getAuthority().matches("ROLE_(ADMIN|PLANT_MANAGER|MAINTENANCE_ENGINEER|RELIABILITY_ENGINEER|HSE_OFFICER|OPERATOR)")))return null;
                            frame.setUser(new org.springframework.security.authentication.UsernamePasswordAuthenticationToken(user,null,user.getAuthorities()));
                        }catch(RuntimeException invalid){return null;}
                    }
                    case SUBSCRIBE -> {
                        if(frame.getUser()==null || !"/topic/events".equals(frame.getDestination()))return null;
                    }
                    case DISCONNECT,UNSUBSCRIBE -> {}
                    default -> {return null;}
                }
                return message;
            }
        });
    }

    @Override
    public void configureMessageBroker(MessageBrokerRegistry config) {
        config.enableSimpleBroker("/topic");
        config.setApplicationDestinationPrefixes("/app");
    }

    @Override
    public void registerStompEndpoints(StompEndpointRegistry registry) {
        registry.addEndpoint("/ws")
                .setAllowedOrigins(origins.split(","))
                .withSockJS();
    }
}
