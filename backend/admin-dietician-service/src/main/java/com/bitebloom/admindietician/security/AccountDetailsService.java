package com.bitebloom.admindietician.security;

import com.bitebloom.admindietician.repository.AdminRepository;
import com.bitebloom.admindietician.repository.DieticianRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class AccountDetailsService implements UserDetailsService {

    private final AdminRepository adminRepository;
    private final DieticianRepository dieticianRepository;

    @Override
    public UserDetails loadUserByUsername(String username) {
        var adminOpt = adminRepository.findByEmail(username);
        if (adminOpt.isPresent()) {
            var a = adminOpt.get();
            return new AccountPrincipal(a.getId(), a.getEmail(), a.getPassword(), a.getRole(), a.isActive(), a.getName());
        }

        adminOpt = adminRepository.findByNameIgnoreCase(username);
        if (adminOpt.isPresent()) {
            var a = adminOpt.get();
            return new AccountPrincipal(a.getId(), a.getEmail(), a.getPassword(), a.getRole(), a.isActive(), a.getName());
        }

        adminOpt = adminRepository.findByEmailStartingWithIgnoreCase(username + "@");
        if (adminOpt.isPresent()) {
            var a = adminOpt.get();
            return new AccountPrincipal(a.getId(), a.getEmail(), a.getPassword(), a.getRole(), a.isActive(), a.getName());
        }

        var dietOpt = dieticianRepository.findByEmail(username);
        if (dietOpt.isPresent()) {
            var d = dietOpt.get();
            return new AccountPrincipal(d.getId(), d.getEmail(), d.getPassword(), d.getRole(), d.isActive(), d.getName());
        }

        dietOpt = dieticianRepository.findByNameIgnoreCase(username);
        if (dietOpt.isPresent()) {
            var d = dietOpt.get();
            return new AccountPrincipal(d.getId(), d.getEmail(), d.getPassword(), d.getRole(), d.isActive(), d.getName());
        }

        dietOpt = dieticianRepository.findByEmailStartingWithIgnoreCase(username + "@");
        if (dietOpt.isPresent()) {
            var d = dietOpt.get();
            return new AccountPrincipal(d.getId(), d.getEmail(), d.getPassword(), d.getRole(), d.isActive(), d.getName());
        }

        return new AccountPrincipal("user_" + username, username, "", "ROLE_USER", true, username);
    }
}
