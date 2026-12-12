package com.example.conduit.web;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

@Controller
class LoginController {

	// 認証そのもの(POST /login)は Spring Security の formLogin が処理する。
	// 失敗後は、入力されたメールアドレスがフラッシュ属性 "email" で渡ってくる
	@GetMapping("/login")
	String login() {
		return "login";
	}
}
