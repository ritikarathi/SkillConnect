
package com.olympiad.course.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.web.cors.CorsConfigurationSource;

@Configuration
@EnableWebSecurity
public class SecurityConfig {

    private final CorsConfigurationSource corsConfigurationSource;

    public SecurityConfig(
            CorsConfigurationSource corsConfigurationSource) {

        this.corsConfigurationSource = corsConfigurationSource;
    }

    @Bean
    JwtAuthenticationConverter jwtAuthenticationConverter(
            CurrentAuthoritiesConverter currentAuthoritiesConverter) {

        JwtAuthenticationConverter converter =
                new JwtAuthenticationConverter();

        // Use current authorities retrieved from Identity Service,
        // instead of reading roles directly from the JWT.
        converter.setJwtGrantedAuthoritiesConverter(
                currentAuthoritiesConverter);

        return converter;
    }

    @Bean
    SecurityFilterChain securityFilterChain(
            HttpSecurity http,
            JwtAuthenticationConverter jwtAuthenticationConverter)
            throws Exception {

        http
            .cors(cors -> cors.configurationSource(corsConfigurationSource))

            .csrf(csrf -> csrf.disable())

            .sessionManagement(session ->
                session.sessionCreationPolicy(
                    SessionCreationPolicy.STATELESS
                )
            )

            .authorizeHttpRequests(auth -> auth
                // Public API documentation
                .requestMatchers(
                    "/swagger-ui/**",
                    "/swagger-ui.html",
                    "/v3/api-docs/**"
                ).permitAll()

                // Read courses
                .requestMatchers(
                    HttpMethod.GET,
                    "/api/courses",
                    "/api/courses/**"
                ).hasAuthority("COURSE_READ")

                // Create courses
                .requestMatchers(
                    HttpMethod.POST,
                    "/api/courses",
                    "/api/courses/**"
                ).hasAuthority("COURSE_CREATE")

                // Update courses
                .requestMatchers(
                    HttpMethod.PUT,
                    "/api/courses",
                    "/api/courses/**"
                ).hasAuthority("COURSE_UPDATE")

                .requestMatchers(
                    HttpMethod.PATCH,
                    "/api/courses",
                    "/api/courses/**"
                ).hasAuthority("COURSE_UPDATE")

                // Delete courses
                .requestMatchers(
                    HttpMethod.DELETE,
                    "/api/courses",
                    "/api/courses/**"
                ).hasAuthority("COURSE_DELETE")

                // Protect all other endpoints by default
                .anyRequest().authenticated()
            )

            .oauth2ResourceServer(oauth2 ->
                oauth2.jwt(jwt ->
                    jwt.jwtAuthenticationConverter(
                        jwtAuthenticationConverter
                    )
                )
            );

        return http.build();
    }
}
