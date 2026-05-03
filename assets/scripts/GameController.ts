import { _decorator, Component, Node, Graphics, Color, UITransform, input, Input, EventTouch, Vec3, instantiate, Prefab, Label, EventKeyboard, KeyCode } from 'cc';
const { ccclass, property } = _decorator;

@ccclass('GameController')
export class GameController extends Component {
    @property(Node)
    spaceship: Node = null;

    @property(Node)
    meteorManager: Node = null;

    @property(Node)
    gameOverUI: Node = null;

    @property(Label)
    scoreLabel: Label = null;

    @property(Prefab)
    meteorPrefab: Prefab = null;

    private _isGameOver: boolean = false;
    private _score: number = 0;
    private _meteorSpawnInterval: number = 1.0;
    private _spawnTimer: number = 0;
    private _meteors: Node[] = [];
    private _spaceshipSpeed: number = 500;
    private _screenWidth: number = 750;
    private _screenHeight: number = 1334;
    private _moveLeft: boolean = false;
    private _moveRight: boolean = false;

    start() {
        this.initGame();
        this.setupInput();
        this.drawSpaceship();
    }

    initGame() {
        this._isGameOver = false;
        this._score = 0;
        this._spawnTimer = 0;
        this.updateScore();
        
        if (this.gameOverUI) {
            this.gameOverUI.active = false;
        }

        this.clearMeteors();
    }

    setupInput() {
        input.on(Input.EventType.TOUCH_START, this.onTouchStart, this);
        input.on(Input.EventType.TOUCH_MOVE, this.onTouchMove, this);
        input.on(Input.EventType.TOUCH_END, this.onTouchEnd, this);
        input.on(Input.EventType.KEY_DOWN, this.onKeyDown, this);
        input.on(Input.EventType.KEY_UP, this.onKeyUp, this);
    }

    onKeyDown(event: EventKeyboard) {
        if (event.keyCode === KeyCode.ARROW_LEFT || event.keyCode === KeyCode.KEY_A) {
            this._moveLeft = true;
        } else if (event.keyCode === KeyCode.ARROW_RIGHT || event.keyCode === KeyCode.KEY_D) {
            this._moveRight = true;
        }
    }

    onKeyUp(event: EventKeyboard) {
        if (event.keyCode === KeyCode.ARROW_LEFT || event.keyCode === KeyCode.KEY_A) {
            this._moveLeft = false;
        } else if (event.keyCode === KeyCode.ARROW_RIGHT || event.keyCode === KeyCode.KEY_D) {
            this._moveRight = false;
        }
    }

    onTouchStart(event: EventTouch) {
        if (this._isGameOver) {
            this.restartGame();
            return;
        }
    }

    onTouchMove(event: EventTouch) {
        if (this._isGameOver || !this.spaceship) return;

        const delta = event.getDelta();
        const pos = this.spaceship.position.clone();
        pos.x += delta.x;
        
        const halfWidth = this._screenWidth / 2 - 40;
        pos.x = Math.max(-halfWidth, Math.min(halfWidth, pos.x));
        
        this.spaceship.setPosition(pos);
    }

    onTouchEnd(event: EventTouch) {
    }

    drawSpaceship() {
        if (!this.spaceship) return;

        const graphics = this.spaceship.getComponent(Graphics);
        if (!graphics) return;

        graphics.clear();
        
        const uiTransform = this.spaceship.getComponent(UITransform);
        const width = uiTransform?.width || 60;
        const height = uiTransform?.height || 80;
        
        const halfWidth = width / 2;
        const halfHeight = height / 2;
        
        graphics.strokeColor = new Color(255, 255, 255, 255);
        graphics.fillColor = new Color(255, 255, 255, 255);
        graphics.lineWidth = 2;
        
        graphics.moveTo(0, halfHeight);
        graphics.lineTo(-halfWidth, -halfHeight);
        graphics.lineTo(halfWidth, -halfHeight);
        graphics.close();
        graphics.fill();
        graphics.stroke();
    }

    update(deltaTime: number) {
        if (this._isGameOver) return;

        this.updateSpaceship(deltaTime);
        this.updateMeteorSpawning(deltaTime);
        this.updateMeteors(deltaTime);
        this.checkCollisions();
        this.updateScorePerTime(deltaTime);
    }

    updateSpaceship(deltaTime: number) {
        if (!this.spaceship) return;

        const pos = this.spaceship.position.clone();
        const moveSpeed = this._spaceshipSpeed * deltaTime;

        if (this._moveLeft) {
            pos.x -= moveSpeed;
        }
        if (this._moveRight) {
            pos.x += moveSpeed;
        }

        const halfWidth = this._screenWidth / 2 - 40;
        pos.x = Math.max(-halfWidth, Math.min(halfWidth, pos.x));
        
        this.spaceship.setPosition(pos);
    }

    updateMeteorSpawning(deltaTime: number) {
        this._spawnTimer += deltaTime;
        if (this._spawnTimer >= this._meteorSpawnInterval) {
            this.spawnMeteor();
            this._spawnTimer = 0;
        }
    }

    spawnMeteor() {
        if (!this.meteorPrefab) {
            this.createMeteorManually();
            return;
        }

        const meteor = instantiate(this.meteorPrefab);
        this.meteorManager.addChild(meteor);
        
        const randomX = (Math.random() - 0.5) * (this._screenWidth - 60);
        meteor.setPosition(new Vec3(randomX, this._screenHeight / 2 + 30, 0));
        
        this._meteors.push(meteor);
    }

    createMeteorManually() {
        const meteor = new Node('Meteor');
        
        const uiTransform = meteor.addComponent(UITransform);
        uiTransform.setContentSize(40, 40);
        
        const graphics = meteor.addComponent(Graphics);
        this.drawMeteor(graphics);
        
        this.meteorManager.addChild(meteor);
        
        const randomX = (Math.random() - 0.5) * (this._screenWidth - 60);
        meteor.setPosition(new Vec3(randomX, this._screenHeight / 2 + 30, 0));
        
        this._meteors.push(meteor);
    }

    drawMeteor(graphics: Graphics) {
        graphics.clear();
        
        const size = 40;
        const halfSize = size / 2;
        
        graphics.strokeColor = new Color(128, 128, 128, 255);
        graphics.fillColor = new Color(128, 128, 128, 255);
        graphics.lineWidth = 2;
        
        graphics.rect(-halfSize, -halfSize, size, size);
        graphics.fill();
        graphics.stroke();
    }

    updateMeteors(deltaTime: number) {
        const speed = 300;
        const toRemove: Node[] = [];

        for (const meteor of this._meteors) {
            const pos = meteor.position.clone();
            pos.y -= speed * deltaTime;
            meteor.setPosition(pos);
            
            if (pos.y < -this._screenHeight / 2 - 50) {
                toRemove.push(meteor);
            }
        }

        for (const meteor of toRemove) {
            const index = this._meteors.indexOf(meteor);
            if (index > -1) {
                this._meteors.splice(index, 1);
            }
            meteor.removeFromParent();
            meteor.destroy();
        }
    }

    checkCollisions() {
        if (!this.spaceship) return;

        const shipPos = this.spaceship.position;
        const shipRadius = 30;

        for (const meteor of this._meteors) {
            const meteorPos = meteor.position;
            const meteorRadius = 20;

            const distance = Math.sqrt(
                Math.pow(shipPos.x - meteorPos.x, 2) + 
                Math.pow(shipPos.y - meteorPos.y, 2)
            );

            if (distance < shipRadius + meteorRadius) {
                this.gameOver();
                break;
            }
        }
    }

    updateScorePerTime(deltaTime: number) {
        this._score += Math.floor(deltaTime * 10);
        this.updateScore();
    }

    updateScore() {
        if (this.scoreLabel) {
            this.scoreLabel.string = `分数: ${this._score}`;
        }
    }

    gameOver() {
        this._isGameOver = true;
        
        if (this.gameOverUI) {
            this.gameOverUI.active = true;
        }
    }

    restartGame() {
        this.initGame();
    }

    clearMeteors() {
        for (const meteor of this._meteors) {
            meteor.removeFromParent();
            meteor.destroy();
        }
        this._meteors = [];
    }

    onDestroy() {
        input.off(Input.EventType.TOUCH_START, this.onTouchStart, this);
        input.off(Input.EventType.TOUCH_MOVE, this.onTouchMove, this);
        input.off(Input.EventType.TOUCH_END, this.onTouchEnd, this);
        input.off(Input.EventType.KEY_DOWN, this.onKeyDown, this);
        input.off(Input.EventType.KEY_UP, this.onKeyUp, this);
    }
}
