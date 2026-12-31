package com.tacitiq.modules.auth.service;

import com.tacitiq.modules.auth.dto.CustomUserDetails;
import com.tacitiq.modules.auth.entity.User;
import com.tacitiq.modules.auth.repository.UserRepository;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

@Service
public class UserDetailsServiceImpl implements UserDetailsService {

    @org.springframework.beans.factory.annotation.Autowired
    private org.springframework.core.env.Environment environment;

    public void checkAccount(User user) {
        if(!environment.acceptsProfiles(org.springframework.core.env.Profiles.of("dev & !prod"))
                && user.getId().toString().startsWith("a0000000-0000-0000-0000-"))
            throw new UsernameNotFoundException("Development account disabled");
    }

    private final UserRepository userRepository;

    public UserDetailsServiceImpl(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    @Override
    public UserDetails loadUserByUsername(String username) throws UsernameNotFoundException {
        User user = userRepository.findByEmail(username)
                .orElseThrow(() -> new UsernameNotFoundException("User not found with email: " + username));
        checkAccount(user);
        return new CustomUserDetails(user);
    }
}
