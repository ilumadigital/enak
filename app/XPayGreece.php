<?php
declare(strict_types=1);

/** XPay Greece sandbox only. Accept one verified full capture per order. */
final class XPayGreece
{
    private const SANDBOX='https://xpaysandbox.nexigroup.com/api/phoenix-0.0/psp/api/v1/orders/';
    public function __construct(private readonly Closure $merchantTransport, private readonly string $origin)
    {
        check((bool)preg_match('~^https://[a-z0-9.-]+$~D',$origin));
    }
    private static function correlation(): string
    {
        $id=random_bytes(16);
        $id[6]=chr((ord($id[6])&15)|64);
        $id[8]=chr((ord($id[8])&63)|128);
        return vsprintf('%s%s-%s-%s-%s-%s%s%s',str_split(bin2hex($id),4));
    }
    public function begin(string $id,int $amount,string $lang):array
    {
        check((bool)preg_match('/^[a-zA-Z0-9_-]{1,27}$/D',$id) && $amount>0);
        $body=[
            'order'=>['orderId'=>$id,'amount'=>(string)$amount,'currency'=>'EUR'],
            'paymentSession'=>[
                'actionType'=>'PAY','amount'=>(string)$amount,'paymentService'=>'CARDS',
                'language'=>$lang==='el'?'ELL':'ENG',
                'resultUrl'=>$this->origin.'/payment/return/',
                'cancelUrl'=>$this->origin.'/payment/cancel/',
                'notificationUrl'=>$this->origin.'/payment/notify/'
            ]
        ];
        $response=($this->merchantTransport)('POST',self::SANDBOX.'hpp',self::correlation(),$body);
        check(!empty($response['securityToken']) && !empty($response['hostedPage']) &&
            parse_url($response['hostedPage'],PHP_URL_SCHEME)==='https');
        // Persist the token on the server. Merchant-approved redirect host still required.
        return ['hostedPage'=>$response['hostedPage'],'securityToken'=>$response['securityToken']];
    }
    public function inspect(string $id,int $amount,string $expectedToken,string $receivedToken):?string
    {
        check($expectedToken!=='' && hash_equals($expectedToken,$receivedToken),'denied');
        return $this->fetchCapture($id,$amount);
    }
    public function fetchCapture(string $id,int $amount):?string
    {
        check((bool)preg_match('/^[a-zA-Z0-9_-]{1,27}$/D',$id) && $amount>0);
        $reply=($this->merchantTransport)('GET',self::SANDBOX.rawurlencode($id),self::correlation(),null);
        $status=$reply['orderStatus']??[];
        $order=$status['order']??[];
        check(($order['orderId']??null)===$id && ($order['currency']??null)==='EUR' &&
            ($order['amount']??null)===(string)$amount,'amount');
        if(($status['capturedAmount']??null)!==(string)$amount || count($reply['operations']??[])!==1)return null;
        $op=$reply['operations'][0];
        if(($op['operationType']??'')!=='CAPTURE'||($op['operationResult']??'')!=='EXECUTED')return null;
        check(($op['orderId']??null)===$id && ($op['operationCurrency']??null)==='EUR' &&
            ($op['operationAmount']??null)===(string)$amount,'amount');
        $operation=$op['operationId']??null;
        check(is_string($operation) && strlen($operation)<=80 && $operation!=='','gateway');
        return $operation;
    }
}
