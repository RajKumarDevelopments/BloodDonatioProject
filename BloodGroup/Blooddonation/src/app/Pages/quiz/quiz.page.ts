import { Component, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { NavController } from '@ionic/angular';

@Component({
  selector: 'app-quiz',
  templateUrl: './quiz.page.html',
  styleUrls: ['./quiz.page.scss'],
})
export class QuizPage implements OnInit {

  constructor(private route: ActivatedRoute, private navCtrl: NavController) { }

  ngOnInit() {
    this.saveBackSource();
  }

  ionViewWillEnter() {
    this.saveBackSource();
  }

  private saveBackSource() {
    const from = this.route.snapshot.queryParamMap.get('from');
    if (from === 'donorguide') {
      sessionStorage.setItem('quiz_back_target', '/donorguide');
    } else if (from === 'home') {
      sessionStorage.setItem('quiz_back_target', '/home');
    }
  }

  goBack() {
    const target = sessionStorage.getItem('quiz_back_target') || '/home';
    this.navCtrl.navigateBack(target);
  }

}
