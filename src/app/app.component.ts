import { Component } from '@angular/core';
import { Router, NavigationEnd } from '@angular/router';
import { filter } from 'rxjs/operators';
import { RouterOutlet } from '@angular/router';
import { NavBarComponent } from "./Header/nav-bar/nav-bar.component";
import { FooterComponent } from "./Footer/footer/footer.component";
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, NavBarComponent, FooterComponent, CommonModule],
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.css']
})
export class AppComponent {
  title = 'sarasa-download-portal';
  showNavBar = true;

  constructor(private router: Router) {
    // this.router.events.pipe(
    //   filter(event => event instanceof NavigationEnd)
    // ).subscribe((event: NavigationEnd) => {
    //   this.showNavBar = !this.isLoginRoute(event.urlAfterRedirects);
    // });
  }

 isLoginRoute(): boolean {
    return this.router.url === '/'; // adjust this path if your login route is different
  }

}
