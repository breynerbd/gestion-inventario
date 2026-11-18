import {Component,ChangeDetectionStrategy,OnInit,OnDestroy} from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { AuthService } from './features/auth/services/auth.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  templateUrl: './app.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './app.component.css'
})
export class AppComponent implements OnInit, OnDestroy{
  constructor(private readonly authService: AuthService) {}

  ngOnInit(): void {
    this.authService.startAutoRefresh();
  }

  ngOnDestroy(): void {
    this.authService.stopAutoRefresh();
  }
}
